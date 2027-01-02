// La croix selon l'endroit. Sur un manège, toujours la même règle : la flèche gauche personnalise
// (on choisit la valeur avec LB et RB), la flèche droite ouvre les défis, et les flèches haut et bas
// font deux gestes propres à l'attraction. Ailleurs, chaque lieu propose les siens.
import { favoris, rangee, ajouter, suivant } from '../favoris.js';
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Defis } from './defis.js';
import { DEFIS, GESTES } from './manege-defis.js';

const at = new THREE.Vector3(), dir = new THREE.Vector3(), screen = new THREE.Vector3(), seatAt = new THREE.Vector3(), push = new THREE.Vector3();
const rand = (a, b) => a + Math.random() * (b - a);
// Les réglages d'un manège qui relèvent de la personnalisation, dans l'ordre où on les propose.
const PERSO = ['etages', 'objets', 'palier', 'descente', 'motif', 'decor', 'circuit', 'kart', 'puissance', 'traineau', 'teinte', 'wagons', 'plancher', 'virages', 'taille', 'parcours', 'pilotes', 'cabine', 'piste', 'bosses', 'niveau', 'conduite', 'train', 'bache', 'largage', 'bras', 'jumelles', 'sommet'];

// ---------- La mascotte : un canard doré suspendu à un petit ballon rouge ----------
function mascot() {
  const g = new THREE.Group();
  g.name = 'canard-dore';
  const sphere = new THREE.SphereGeometry(1, 18, 14), tip = new THREE.ConeGeometry(0.14, 0.2, 8), thread = new THREE.CylinderGeometry(0.012, 0.012, 1.1, 5);
  const paints = new Map();
  const mesh = (geometry, color, x, y, z, sx = 1, sy = sx, sz = sx) => {
    if (!paints.has(color)) paints.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: color, emissiveIntensity: 0.3 }));
    const m = new THREE.Mesh(geometry, paints.get(color));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    g.add(m);
    return m;
  };
  mesh(sphere, '#ffcf2e', 0, 0, 0, 0.42, 0.34, 0.52);
  mesh(sphere, '#ffcf2e', 0, 0.42, 0.3, 0.25);
  mesh(tip, '#ff7a1c', 0, 0.38, 0.58, 1.1).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) mesh(sphere, '#1d2150', s * 0.11, 0.49, 0.5, 0.045);
  mesh(thread, '#f4f1ea', 0, 1, 0, 1, 1, 1);
  mesh(sphere, '#e2475f', 0, 1.95, 0, 0.42, 0.52, 0.42);
  return g;
}

const CANARD = {
  id: 'canard', name: 'Le canard doré', kind: 'monde', verb: 'Regarder', low: true,
  rule: 'Un canard doré est caché autour du manège : cherchez-le avec le stick droit.',
  result: (run) => `Trouvé en ${Math.round(run.score)} s`,
  start(run) {
    const ride = run.p.guest.riding, centre = ride.centre ?? at.set(ride.spot.x, 0, ride.spot.z);
    const a = rand(0, Math.PI * 2), r = rand(7, 7 + Math.min(14, ride.distance ?? 9));
    const thing = mascot();
    thing.position.set(centre.x + Math.sin(a) * r, rand(2.5, 9), centre.z + Math.cos(a) * r);
    run.add(thing, {});
    run.held = 0;
    run.sight.hidden = false;
    run.stage.innerHTML = '<i class="vers" hidden></i>';
  },
  update(run, dt, cam) {
    const t = run.things[0];
    t.mesh.rotation.y += dt * 0.8;
    cam.getWorldDirection(dir);
    screen.copy(t.mesh.position).project(cam);
    at.copy(t.mesh.position).sub(cam.position);
    const angle = at.angleTo(dir);
    run.held = angle < 0.11 && at.length() < 90 ? run.held + dt : 0;
    run.sight.classList.toggle('sur', run.held > 0);
    run.sight.style.setProperty('--plein', String(Math.min(1, run.held / 0.6)));
    run.status(angle < 0.35 ? 'Vous brûlez' : angle < 1 ? 'C’est tiède' : 'C’est froid', `${Math.round(run.time)} s`);
    // Au bout d'un moment, une flèche vient en aide.
    const arrow = run.stage.firstElementChild;
    const out = run.time > 25 && (angle > 1.4 || Math.abs(screen.x) > 1 || Math.abs(screen.y) > 1);
    arrow.hidden = !out;
    if (out) {
      const sign = angle < 1.4 ? 1 : -1, a = Math.atan2(screen.y * sign, screen.x * sign * cam.aspect);
      arrow.style.transform = `translate(-50%, -50%) rotate(${(-a).toFixed(3)}rad) translateX(150px)`;
    }
    if (run.held >= 0.6) {
      run.score = Math.max(1, Math.round(run.time));
      run.end(true, 'Canard trouvé !');
    }
  },
};
// Pour un manège qui n'aurait pas les siens.
const GENERIC = [{ id: 'ballons', name: 'Les ballons', rule: 'Visez les ballons et lancez.', kind: 'viser', prop: 'balle' }];

const lieuDe = (croix, p) => p.guest.base?.id ?? croix.here(p)?.id ?? null;
export class Croix {
  constructor({ scene, toast, store, recall, rectOf, zone, effects, players = [] }) {
    Object.assign(this, { scene, toast, rectOf, zone, effects, players });
    this.defis = new Defis({ scene, toast, store, recall, rectOf });
    this.defis.mate = (p, host, def) => this.mate(p, host, def);
    this.panels = new Map(); // joueur → le réglage qu'il est en train de choisir
    this.preps = new Map(); // joueur → l'écran de préparation d'une partie
    this.nudges = new Map(); // manège → le temps pendant lequel un geste change son allure
  }

  // ---------- Ce dont se servent les gestes ----------
  // Accélère (k > 1) ou freine (k < 1) le manège quelques instants.
  nudge(base, k, seconds) {
    const nudge = this.nudges.get(base);
    if (nudge) base.rate = nudge.keep;
    const keep = base.rate ?? 1;
    base.rate = keep * k;
    this.nudges.set(base, { keep, set: keep * k, left: seconds });
  }
  sparks(g, color) {
    g.riding.seat.getWorldPosition(seatAt);
    this.effects?.confetti.burst(seatAt.setY(seatAt.y + 1.2), 60, 3.5, 0.45, color, 2);
  }
  spray(g, color) {
    g.riding.seat.getWorldPosition(seatAt);
    for (let i = 0; i < 70; i++) {
      push.set((Math.random() - 0.5) * 6, 2 + Math.random() * 4, (Math.random() - 0.5) * 6);
      this.effects?.spray.emit(seatAt, push, color, 0.3, 1);
    }
  }

  // Le manège, vu par les défis : ses épreuves, et de quoi revenir ensuite à la vue d'avant.
  host(p) {
    const g = p.guest, base = g.base;
    let view = null;
    return {
      id: base.id, name: base.name, list: base.defis ?? DEFIS[base.id] ?? GENERIC,
      extras: [
        { label: 'Photo souvenir', run: () => g.photo() },
        { label: 'Canard doré', run: () => this.defis.play(p, this.host(p), CANARD) },
      ],
      valid: () => Boolean(g.riding) && g.base === base,
      // On vise mieux depuis son siège.
      enter: () => {
        view = g.view;
        // Au volant d'une auto tamponneuse, mieux vaut voir toute la piste.
        if ((g.view === 'bord') === Boolean(base.chase)) g.nextView();
      },
      exit: () => {
        if (g.riding && g.base === base && view && g.view !== view) g.nextView();
      },
    };
  }

  // L'autre joueur, s'il est sur le même manège ou dans le même lieu : le défi les prend tous les deux.
  mate(p, host, def) {
    const o = this.players.find((q) => q !== p);
    if (!o) return null;
    let other = null;
    if (p.guest.riding) {
      if (o.guest.riding && o.guest.base === p.guest.base) other = this.host(o);
    } else {
      const place = this.here(o);
      if (place?.id === host.id) other = this.placeHost(o, place);
    }
    return other && { p: o, host: other, def: other.list.find((d) => d.id === def.id) ?? def };
  }

  // ---------- Les lieux à pied ----------
  // Un lieu (mer de balles, labyrinthe, eau…) se décrit comme un manège : { id, name, settings,
  // defis, gestes }. Il est rendu par sa zone dans « place ».
  here(p) { return p.guest.riding ? null : this.zone(p)?.place ?? null; }
  placeHost(p, place) {
    return {
      id: place.id, name: place.name, list: place.defis, settings: place.settings,
      extras: [{ label: 'Photo souvenir', run: () => (place.photo ? place.photo() : p.guest.photo()) }, ...(place.extras ?? [])],
      // La neige, le volley et les concours se préparent avant de commencer, d'où qu'on les lance.
      // Un défi peut aussi apporter ses propres réglages.
      prepare: place.defis?.some((d) => d.settings) || (place.settings?.length && /^(hiver-|chateau-|baie-|maison-|volley$|concours$|cimes$|etoiles$|glisse$)/.test(place.id))
        ? (def) => (def.settings || /^(hiver-|chateau-|baie-|maison-|volley$|concours$|cimes$|etoiles$|glisse$)/.test(place.id) ? this.prepare(p, def) : void this.defis.play(p, this.placeHost(p, place), def)) : null,
      // Les lieux qui ont leur propre décor (les rivières) y font apparaître les objets du défi.
      scene: place.scene,
      valid: () => this.here(p)?.id === place.id,
      enter: () => place.enter?.(p),
      exit: () => place.exit?.(p),
    };
  }

  // Là où l'on ne prend pas de véhicule (patinoire, bataille, igloo…), LB et RB changent autre chose :
  // le bonnet, les boules. « step » rend faux si le lieu laisse les véhicules.
  swap(p) { return this.here(p)?.swap ?? null; }
  swapLabel(p) {
    const s = this.swap(p);
    return s && `${s.title} : ${s.names[s.at(p)].toLowerCase()}`;
  }
  step(p, d) {
    const s = this.swap(p);
    if (!s) return false;
    const i = (s.at(p) + d + s.names.length) % s.names.length;
    s.set(p, i);
    sound.note(6 + i * 2, 0.12);
    return true;
  }

  // Ce que font les quatre flèches pour ce joueur ; « null » : leurs usages habituels.
  actions(p) {
    const g = p.guest, state = this.defis.state(p);
    const label = (text) => ({ label: text });
    if (this.preps.has(p)) return { left: label('Moins'), right: label('Plus'), up: label('Précédent'), down: label('Suivant') };
    if (state === 'menu') return { left: label('‹ Choisir'), right: label('Choisir ›'), up: label('Cartes'), down: label('Autres') };
    if (state) {
      if (this.defis.usesArrows(p)) {
        const own = this.defis.runs.get(p)?.def.arrows;
        return { left: label(own?.left ?? 'Gauche'), right: label(own?.right ?? 'Droite'), up: label(own?.up ?? 'Haut'), down: label(own?.down ?? 'Bas') };
      }
      return { left: label('—'), right: label('Arrêter'), up: label('—'), down: label('—') };
    }
    if (g.riding?.rest) return null;
    if (this.panels.has(p)) return { left: label('Réglage suivant'), right: label('Fermer'), up: label('Précédent'), down: label('Suivant') };
    if (!g.riding) {
      const zone = this.zone(p), place = zone?.place;
      if (!place) return zone;
      const out = { ...zone };
      if (place.settings?.length) out.left = { label: 'Personnaliser', run: () => this.personalise(p) };
      if (place.defis?.length) out.right = { label: 'Défi', run: () => this.defis.open(p, this.placeHost(p, place)) };
      for (const way of ['up', 'down']) {
        const geste = place.gestes?.[way];
        if (geste) out[way] = { label: geste.label, run: () => geste.run(p, this) };
      }
      return out;
    }
    const base = g.base, gestes = base.gestes ?? GESTES[base.id];
    const out = {
      right: { label: 'Défi', run: () => this.defis.open(p, this.host(p)) },
    };
    if (this.items(p).length) out.left = { label: 'Personnaliser', run: () => this.personalise(p) };
    // Là où la croix se tient enfoncée pour monter et descendre, elle ne fait que cela.
    if (base.climbs) Object.assign(out, { up: label('Monter'), down: label('Descendre') });
    else for (const way of ['up', 'down']) {
      const geste = gestes?.[way];
      if (geste) out[way] = { label: geste.label, run: () => geste.run(g, this) };
    }
    out.down ??= { label: 'Photo', run: () => g.photo() };
    if (!out.left) out.left = { label: 'Photo', run: () => g.photo() };
    return out;
  }

  press(p, way) {
    if (this.defis.state(p) === 'jeu') way = this.fleche?.(p, way) ?? way; // le handicap « à l'envers »
    // Un jeu en cours peut se servir des flèches avant tout le reste (pierre-feuille-ciseaux).
    if (this.capture?.(p, way)) return true;
    const prep = this.preps.get(p);
    if (prep) {
      const n = this.items(p).length;
      if (way === 'up' || way === 'down') {
        prep.at = (prep.at + (way === 'up' ? n - 1 : 1)) % n;
        this.draw(p, prep);
        sound.click(1);
      } else this.bumper(p, way === 'left' || way === 'lb' ? -1 : 1);
      return true;
    }
    const state = this.defis.state(p);
    if (state) {
      if (state === 'jeu' && way === 'rt') return false; // courir reste courir, même au milieu d'un jeu
      if (state === 'jeu' && !this.defis.usesArrows(p)) {
        if (way === 'right') this.defis.close(p);
        return true;
      }
      return this.defis.press(p, way);
    }
    const panel = this.panels.get(p);
    if (panel) {
      const n = this.items(p).length;
      if (way === 'rb' || way === 'rt') return this.bumper(p, 1);
      if (way === 'right') this.shut(p);
      else {
        panel.at = (panel.at + (way === 'up' ? n - 1 : 1)) % n;
        panel.left = 9;
        this.draw(p);
        sound.click(1);
      }
      return true;
    }
    const action = this.actions(p)?.[way];
    action?.run?.();
    return Boolean(action);
  }

  // ---------- La personnalisation ----------
  items(p) {
    const g = p.guest, ride = g.riding;
    if (!ride) {
      const own = this.preps.get(p)?.def.settings;
      return (own ? own() : this.here(p)?.settings ?? []).map((option) => ({
        title: option.title, names: option.names, at: () => option.at,
        step: (d) => {
          option.at = (option.at + d + option.names.length) % option.names.length;
          option.set(option.at, p);
          this.preps.get(p)?.apercu?.changed(option.id, p);
          sound.note(5 + option.at * 2, 0.12);
        },
      }));
    }
    const base = g.base, items = [];
    if (ride.size) items.push({ title: ride.size.title, names: ride.size.names, at: () => ride.size.at, step: (d) => g.cycleSize(d) });
    const lift = base.lift;
    if (lift?.names && !base.climbs) {
      items.push({
        title: 'Hauteur', names: lift.names, at: () => lift.level,
        step: (d) => {
          lift.set((lift.level + d + lift.names.length) % lift.names.length);
          applyStyle(this.scene);
          sound.note(6 + lift.level * 2, 0.14);
        },
      });
    }
    // Tous les réglages du manège, ceux de fabrication d’abord.
    const rank = (o) => (PERSO.indexOf(o.id) + 1 || PERSO.length + 1);
    for (const option of [...(base.options ?? [])].sort((x, y) => rank(x) - rank(y))) {
      items.push({
        title: option.title, names: option.names, at: () => option.at,
        step: (d) => {
          option.at = (option.at + d + option.names.length) % option.names.length;
          option.set?.(option.at, g);
          applyStyle(this.scene);
          sound.note(5 + option.at * 2, 0.12);
        },
      });
    }
    return items;
  }

  personalise(p) {
    const root = document.createElement('div');
    root.className = 'perso';
    root.innerHTML = '<div class="feuille"><h3>Personnaliser</h3><ul></ul><p class="aide">Flèche gauche : réglage suivant · LB et RB : changer · B : fermer</p></div>';
    root.addEventListener('click', (e) => {
      const row = e.target.closest('li'), step = Number(e.target.closest('button')?.dataset.step);
      const panel = this.panels.get(p);
      if (!row || !panel) return;
      panel.at = [...row.parentNode.children].indexOf(row);
      panel.left = 9;
      if (step) this.items(p)[panel.at]?.step(step);
      this.draw(p);
    });
    document.body.append(root);
    this.panels.set(p, { root, at: 0, left: 9, base: p.guest.base ?? this.here(p)?.id });
    this.draw(p);
    sound.click(2);
  }

  // ---------- La préparation d'une partie : ses réglages, puis « C'est parti » ----------
  preparing(p) { return this.preps.has(p); }

  prepare(p, def) {
    const place = this.here(p);
    if (!place) return;
    if (!place.settings?.length && !def.settings) return void this.defis.play(p, this.placeHost(p, place), def);
    this.shut(p);
    this.defis.close(p);
    this.unprepare(p);
    const root = document.createElement('div');
    root.className = 'prep';
    root.innerHTML = '<div class="feuille"><h3></h3><p class="regle"></p><ul></ul><div class="bas"><button type="button" class="chip" data-do="go">C’est parti (A)</button><button type="button" class="chip" data-do="no">Annuler (B)</button></div><p class="aide">Haut et bas : réglage · gauche et droite : valeur</p></div>';
    root.querySelector('h3').textContent = def.name;
    root.querySelector('.regle').textContent = def.rule ?? '';
    root.addEventListener('click', (e) => {
      const prep = this.preps.get(p), button = e.target.closest('button'), row = e.target.closest('li');
      if (!prep) return;
      if (button?.dataset.do === 'go') return void this.confirm(p);
      if (button?.dataset.do === 'no') return void this.back(p);
      if (!row) return;
      prep.at = [...row.parentNode.children].indexOf(row);
      const step = Number(button?.dataset.step);
      if (step) this.items(p)[prep.at]?.step(step);
      this.draw(p, prep);
    });
    document.body.append(root);
    const prep = { root, def, at: 0, place: place.id, apercu: place.apercu };
    this.preps.set(p, prep);
    // Ce que l'on règle se voit tout de suite derrière le panneau.
    if (place.apercu) (root.classList.add('vitrine'), place.apercu.open(p));
    this.draw(p, prep);
    sound.note(9, 0.12);
  }

  unprepare(p) {
    const prep = this.preps.get(p);
    prep?.root.remove();
    prep?.apercu?.close(p);
    return this.preps.delete(p);
  }

  // « C'est parti » : la partie commence avec ce qui vient d'être choisi.
  begin(p) {
    const prep = this.preps.get(p), place = this.here(p);
    this.unprepare(p);
    if (!prep || place?.id !== prep.place) return;
    // L'autre joueur, s'il préparait la même partie, est pris dedans.
    for (const [q, other] of this.preps) if (other.place === prep.place) this.unprepare(q);
    this.defis.play(p, this.placeHost(p, place), place.defis.find((d) => d.id === prep.def.id) ?? prep.def);
  }

  draw(p, panel = this.panels.get(p)) {
    if (!panel) return;
    const items = this.items(p), list = panel.root.querySelector('ul'), id = panel.def?.settings ? `${lieuDe(this, p)}-${panel.def.id}` : lieuDe(this, p);
    // Les combinaisons préférées de ce lieu (50).
    const signe = id && `${items.map((it) => it.at())}|${favoris(id).length}`;
    if (signe && signe !== panel.signe) {
      panel.signe = signe; panel.lieu = id;
      const row = rangee(id, items, () => { panel.left = 9; panel.signe = null; this.draw(p, panel); });
      const old = panel.root.querySelector('.favoris');
      if (old) old.replaceWith(row); else list.after(row);
    }
    while (list.children.length > items.length) list.lastChild.remove();
    items.forEach((item, i) => {
      let row = list.children[i];
      if (!row) {
        row = document.createElement('li');
        row.innerHTML = '<small></small><button type="button" data-step="-1">‹</button><strong></strong><button type="button" data-step="1">›</button>';
        list.append(row);
      }
      row.classList.toggle('choisi', i === panel.at);
      const title = row.querySelector('small'), value = row.querySelector('strong'), now = item.names[item.at()];
      if (title.textContent !== item.title) title.textContent = item.title;
      if (value.textContent !== now) value.textContent = now;
    });
    // Quand la liste dépasse, la ligne choisie reste en vue.
    const row = list.children[panel.at];
    if (row) list.scrollTop = Math.min(row.offsetTop, Math.max(list.scrollTop, row.offsetTop + row.offsetHeight - list.clientHeight));
  }

  shut(p) {
    const panel = this.panels.get(p);
    if (!panel) return;
    panel.root.remove();
    this.panels.delete(p);
    sound.click(0);
  }

  // LB et RB, tant que le choix est ouvert.
  bumper(p, step) {
    const panel = this.panels.get(p) ?? this.preps.get(p);
    if (!panel) return Boolean(this.defis.state(p));
    this.items(p)[panel.at]?.step(step);
    panel.left = 9;
    this.draw(p, panel);
    return true;
  }

  barLabel(p) {
    const panel = this.panels.get(p), item = panel && this.items(p)[panel.at];
    const value = item && String(item.names[item.at()]);
    return item ? `${item.title} : ${value.charAt(0).toUpperCase()}${value.slice(1)}` : null;
  }

  // ---------- A et B ----------
  button(p, key) {
    const panel = this.preps.get(p) ?? this.panels.get(p);
    if (panel?.lieu && (key === 'x' || key === 'y')) {
      const items = this.items(p);
      if (key === 'y') { const n = ajouter(panel.lieu, items); this.toast(`Combinaison gardée : préféré ${n + 1}.`); } else if (suivant(panel.lieu, items) < 0) this.toast('Gardez d’abord une combinaison avec Y.');
      sound.star();
      panel.left = 9; panel.signe = null;
      this.draw(p, panel);
      return true;
    }
    return this.defis.button(p, key);
  }

  // Les gestes au choix de l'épreuve en cours, par touche.
  moves(p) {
    const run = this.defis.runs.get(p);
    const list = run && !run.over && run.def.buttons;
    return list ? Object.fromEntries(list.map((b) => [b.key, b.label])) : null;
  }

  confirm(p) {
    if (this.preps.has(p)) {
      this.begin(p);
      return true;
    }
    return this.defis.confirm(p);
  }

  back(p) {
    if (this.unprepare(p)) {
      sound.click(0);
      return true;
    }
    if (this.panels.has(p)) {
      this.shut(p);
      return true;
    }
    return this.defis.back(p);
  }

  // Pendant qu'on choisit une carte, ou que les flèches servent au jeu, le personnage ne bouge pas.
  freezes(p) {
    if (this.preps.has(p)) return true;
    const state = this.defis.state(p);
    return state === 'menu' || (Boolean(state) && this.defis.usesArrows(p) && !this.defis.free(p));
  }

  verb(p) {
    return this.preps.has(p) ? 'Commencer' : this.defis.verb(p);
  }

  update(dt, camera, players, shown) {
    for (const [base, nudge] of this.nudges) {
      if ((nudge.left -= dt) > 0) continue;
      // Si l'allure a été changée entre-temps, on la laisse.
      if (base.rate === nudge.set) base.rate = nudge.keep;
      this.nudges.delete(base);
    }
    this.defis.update(dt, camera, shown);
    for (const [p, prep] of this.preps) {
      if (this.here(p)?.id !== prep.place || this.defis.state(p)) {
        this.unprepare(p);
        continue;
      }
      prep.root.hidden = !shown;
      const rect = this.rectOf(p);
      Object.assign(prep.root.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` });
    }
    for (const [p, panel] of this.panels) {
      panel.left -= dt;
      if (panel.left <= 0 || (p.guest.base ?? this.here(p)?.id) !== panel.base || this.defis.state(p)) {
        this.shut(p);
        continue;
      }
      panel.root.hidden = !shown;
      const rect = this.rectOf(p);
      Object.assign(panel.root.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` });
    }
  }
}
