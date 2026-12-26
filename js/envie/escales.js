// Les escales : une mission à bord de chaque grand voyage (189), l'album des créatures photographiées
// (190) et l'aquarium que l'on remplit en pêchant depuis la barque (191).
import { THREE } from '../core.js';
import { sound } from '../audio.js';
import { VOYAGE_MISSIONS } from './catalogue.js';
import { node, gauge } from './outils.js';

const box = new THREE.Box3(), sphere = new THREE.Sphere(), at = new THREE.Vector3(), seen = new THREE.Vector3();

export class Escales {
  constructor(envie) {
    this.envie = envie;
    this.cache = new WeakMap();
    this.want = null;
    this.tank = null;
    this.photos = envie.read('envie-photos') ?? {};
    // Les parties enregistrées avant le rangement à part : les images quittent la progression.
    let moved = false;
    for (const [name, entry] of Object.entries(envie.data.creatures ?? {})) {
      if (!entry.url) continue;
      this.photos[name] = entry.url;
      delete entry.url;
      moved = true;
    }
    if (moved) { envie.write('envie-photos', this.photos); envie.save(); }
    this.chip = node('div');
    this.chip.id = 'envie-voyage';
    this.chip.hidden = true;
    const text = node('span');
    const button = node('button', 'chip', 'Photo');
    button.type = 'button';
    button.addEventListener('click', () => { button.blur(); sound.unlock(); this.shoot(); });
    this.chip.append(text, button);
    this.text = text;
    // Dans la colonne des messages : rien ne se chevauche.
    (document.getElementById('notes') ?? document.body).append(this.chip);
  }

  get data() { return this.envie.data; }
  get album_() { return (this.data.creatures ??= {}); }

  // Les sujets d'un monde, avec leur centre et leur taille, mesurés une seule fois.
  sights(world) {
    let list = this.cache.get(world);
    if (list) return list;
    list = [];
    world.scene.updateMatrixWorld(true);
    world.scene.traverse((o) => {
      if (!o.userData.sight) return;
      let radius = 1.5;
      const local = new THREE.Vector3();
      if (o.children.length || o.geometry) {
        box.setFromObject(o);
        if (!box.isEmpty()) {
          box.getBoundingSphere(sphere);
          radius = sphere.radius;
          local.copy(o.worldToLocal(sphere.center));
        }
      }
      list.push({ o, name: o.userData.sight, local, radius });
    });
    this.cache.set(world, list);
    return list;
  }

  // Le sujet le mieux cadré : près du centre de l'image, et pas trop loin.
  aimed(world, camera) {
    camera.updateMatrixWorld();
    let best = null, score = Infinity;
    for (const s of this.sights(world)) {
      if (!s.o.visible) continue;
      at.copy(s.local).applyMatrix4(s.o.matrixWorld);
      const far = camera.position.distanceTo(at) - s.radius;
      if (far > 130) continue;
      seen.copy(at).project(camera);
      if (seen.z > 1 || Math.abs(seen.x) > 0.92 || Math.abs(seen.y) > 0.92) continue;
      const mine = Math.hypot(seen.x, seen.y) + Math.max(0, far) / 260 - (this.album_[s.name] ? 0 : 0.35);
      if (mine < score) (score = mine), (best = s);
    }
    return best;
  }

  shoot() {
    const { app, voyages, camera, toast } = this.envie.game;
    if (app.mode !== 'coaster' || !voyages.world || this.want) return;
    const found = this.aimed(voyages.world, camera);
    sound.clack();
    if (!found) return toast('Rien de remarquable dans le viseur. Tournez la tête et réessayez.');
    this.want = { name: found.name, ride: voyages.def };
  }

  // Appelé juste après le dessin : c'est le seul moment où l'image peut être relue.
  afterRender(canvas) {
    const want = this.want;
    if (!want) return;
    this.want = null;
    const small = document.createElement('canvas');
    small.width = 240;
    small.height = Math.round((240 * canvas.height) / canvas.width);
    small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height);
    this.keep(want.name, want.ride, small.toDataURL('image/jpeg', 0.66));
  }

  keep(name, ride, url) {
    const fresh = !this.album_[name];
    const entry = (this.album_[name] ??= { count: 0 });
    entry.count++;
    this.photos[name] = url;
    this.envie.write('envie-photos', this.photos);
    entry.ride = ride.name;
    this.envie.touch();
    this.envie.game.toast(`Photo : ${name}${fresh ? ', nouveau dans votre album !' : '.'}`);
    if (fresh) this.envie.add('créatures');
    if (name === 'Baleine') this.envie.add('baleines');
    this.envie.add('photos');
    this.mission(ride, name);
    this.envie.save();
  }

  // ---------- 189. La mission du voyage ----------
  progress(id) {
    return (this.data.trips ??= {})[id] ?? { names: [], done: false };
  }
  mission(ride, name) {
    const def = VOYAGE_MISSIONS[ride.id];
    if (!def || (def.only && def.only !== name)) return;
    const p = this.progress(ride.id);
    if (p.names.includes(name)) return;
    p.names.push(name);
    this.data.trips[ride.id] = p;
    if (!p.done && p.names.length >= def.goal) {
      p.done = true;
      this.envie.add('voyagemissions');
      this.envie.give(30);
      this.envie.announce(`Mission du voyage accomplie : ${def.text.replace(/^Photographiez/, 'vous avez photographié')} ! + 30 jetons`, true);
    }
    this.envie.touch();
  }

  // ---------- 191. L'aquarium ----------
  fished(name, color) {
    const fish = (this.data.fish ??= {});
    const entry = (fish[name] ??= { count: 0, color });
    entry.count++;
    this.envie.add('poissons');
    this.envie.save();
  }

  // ---------- Chaque image ----------
  update(dt, time) {
    const { app, voyages, label, players } = this.envie.game;
    const ride = app.mode === 'coaster' ? voyages.def : null;
    this.chip.hidden = !ride;
    if (ride) {
      const def = VOYAGE_MISSIONS[ride.id], p = this.progress(ride.id);
      const key = label(players[0], 'snap');
      const line = def ? (p.done ? 'Mission accomplie. Photographiez ce qui vous plaît.' : `${def.text} (${Math.min(def.goal, p.names.length)}/${def.goal})`) : 'Photographiez ce qui vous plaît.';
      const full = key ? `${line} · ${key}` : line;
      if (this.text.textContent !== full) this.text.textContent = full;
    }
    if (this.tank) this.swim(time);
  }

  // ---------- Les écrans ----------
  album() {
    const list = node('div', 'envie-album');
    const names = Object.keys(this.album_);
    if (!names.length) list.append(node('p', 'note', 'Prenez une photo pendant un grand voyage : elle arrivera ici.'));
    for (const name of names) {
      const entry = this.album_[name];
      const figure = node('figure');
      const img = node('img');
      img.src = this.photos[name] ?? '';
      img.alt = name;
      // Après une reprise sur un autre appareil, le sujet reste acquis, sans son image.
      figure.append(this.photos[name] ? img : node('p', 'note', 'Photo restée sur un autre appareil.'), node('figcaption', '', `${name} · ${entry.ride}`));
      list.append(figure);
    }
    const done = Object.values(this.data.trips ?? {}).filter((p) => p.done).length;
    const many = (n, one, more) => `${n} ${n > 1 ? more : one}`;
    this.envie.show('Album des créatures', `${many(names.length, 'sujet photographié', 'sujets photographiés')}, ${many(done, 'mission de voyage réussie', 'missions de voyage réussies')}.`, [this.envie.back(() => this.envie.trophies())], list);
  }

  aquarium() {
    const fish = this.data.fish ?? {};
    const canvas = node('canvas', 'envie-aquarium');
    canvas.width = 640;
    canvas.height = 300;
    const swimmers = [];
    for (const [name, f] of Object.entries(fish)) {
      for (let i = 0; i < Math.min(6, f.count); i++) {
        swimmers.push({ name, color: f.color, x: Math.random() * 640, y: name === 'une vieille botte' ? 268 : 40 + Math.random() * 200, v: (18 + Math.random() * 34) * (Math.random() < 0.5 ? -1 : 1), s: 0.75 + Math.random() * 0.5, ph: Math.random() * 6 });
      }
    }
    const list = node('div', 'envie-liste');
    list.append(canvas);
    for (const [name, f] of Object.entries(fish)) list.append(gauge(name, f.count, Math.max(5, f.count)));
    this.tank = { canvas, swimmers, last: 0 };
    this.swim(0);
    const total = Object.values(fish).reduce((n, f) => n + f.count, 0);
    const left = Math.max(0, 6 - Object.keys(fish).length);
    const rest = left ? `Il reste à découvrir ${left} ${left > 1 ? 'espèces' : 'espèce'}.` : 'Toutes les espèces sont découvertes.';
    this.envie.show('Aquarium', total ? `${total} ${total > 1 ? 'prises' : 'prise'}. ${rest}` : 'Vide pour l’instant : lancez la ligne depuis la barque, en balade.', [this.envie.back(() => this.envie.trophies())], list);
  }

  swim(time) {
    const { canvas, swimmers } = this.tank;
    if (time && !canvas.isConnected) return (this.tank = null);
    const dt = Math.min(0.05, Math.max(0, time - (this.tank.last || time)));
    this.tank.last = time;
    const g = canvas.getContext('2d');
    const water = g.createLinearGradient(0, 0, 0, 300);
    water.addColorStop(0, '#6fd2ff');
    water.addColorStop(1, '#14518f');
    g.fillStyle = water;
    g.fillRect(0, 0, 640, 300);
    g.fillStyle = '#e8cf94';
    g.fillRect(0, 276, 640, 24);
    g.strokeStyle = '#2f9a5a';
    g.lineWidth = 7;
    g.lineCap = 'round';
    for (let x = 40; x < 640; x += 96) {
      g.beginPath();
      g.moveTo(x, 280);
      g.quadraticCurveTo(x + Math.sin(time * 1.4 + x) * 16, 240, x + Math.sin(time + x) * 20, 205);
      g.stroke();
    }
    for (const f of swimmers) {
      const boot = f.name === 'une vieille botte';
      if (!boot) f.x = (f.x + f.v * dt + 700) % 700;
      const x = f.x - 30, y = f.y + (boot ? 0 : Math.sin(time * 1.8 + f.ph) * 6), d = Math.sign(f.v), s = f.s;
      g.fillStyle = f.color;
      g.beginPath();
      if (boot) {
        g.fillRect(x, y - 24, 18, 26);
        g.fillRect(x, y - 6, 34, 12);
        continue;
      }
      g.ellipse(x, y, 24 * s, 13 * s, 0, 0, 7);
      g.moveTo(x - d * 20 * s, y);
      g.lineTo(x - d * 38 * s, y - 12 * s);
      g.lineTo(x - d * 38 * s, y + 12 * s);
      g.fill();
      g.fillStyle = '#14233c';
      g.beginPath();
      g.arc(x + d * 13 * s, y - 3 * s, 2.6 * s, 0, 7);
      g.fill();
    }
  }
}
