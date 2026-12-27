// Ce qui prend la caméra : l'arrivée en montgolfière (101), la bande-annonce (102), la contemplation (114),
// la longue-vue des excursions, et le support du mode photo.
import { THREE, applyStyle, canvasTexture, reducedMotion } from '../core.js';
import { sound } from '../audio.js';
import { LAGOON, WHEELS, FETE, SKATE, COASTER } from '../layout.js';
import { FAR } from '../horizon.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, cyl, put, group, beam, gold, wood, el } from './outils.js';
import { t } from './langue.js';

const smooth = (k) => k * k * (3 - 2 * k);
const mix = (a, b, k, out) => out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);

// Un plan : de « from » à « to », le regard de « at » à « at2 ».
const shot = (title, sub, from, to, at, at2 = at, long = 6, fov = 54) => ({ title, sub, from, to, at, at2, long, fov });

export function viewpoints() {
  const titan = WHEELS.find((w) => w.id === 'titan');
  const { chateau, phare } = FAR;
  return [
    shot('Le parc tout entier', 'Depuis le ciel', [-70, 110, 210], [70, 110, 210], [0, -5, 0]),
    shot('Le lagon', 'La rive ouest, au ras de l’eau', [34, 11, 30], [34, 14, -40], [LAGOON.x, 2, LAGOON.z]),
    shot('Au sommet de la roue Titan', 'La plus haute de toutes', [titan.x + 6, 104, titan.z + 8], [titan.x + 30, 104, titan.z - 12], [30, 0, 0]),
    shot('L’entrée du parc', 'Le portique et la fête', [-24, 9, 100], [2, 12, 98], [-6, 5, 50]),
    shot('La Scène des Lucioles', 'Le soir, on y danse', [FETE.concert.x + 22, 12, FETE.concert.z - 22], [FETE.concert.x - 14, 9, FETE.concert.z - 24], [FETE.concert.x, 3, FETE.concert.z + 4]),
    shot('La grotte derrière la cascade', 'Il faut traverser l’eau', [FETE.grotte.x + 30, 16, FETE.grotte.z + 18], [FETE.grotte.x + 30, 8, FETE.grotte.z - 8], [FETE.grotte.x, 3, FETE.grotte.z]),
    shot('La plage', 'Les parasols et le poste de secours', [FETE.plage.x - 46, 22, FETE.plage.z + 36], [FETE.plage.x - 40, 14, FETE.plage.z - 26], [FETE.plage.x + 6, 0, FETE.plage.z]),
    shot('La cour du château', 'Sur la colline', [chateau.x - 40, chateau.y + 24, chateau.z + 70], [chateau.x + 40, chateau.y + 20, chateau.z + 70], [chateau.x, chateau.y + 6, chateau.z]),
    shot('Depuis le phare', 'Le parc au loin', [phare.x, phare.y + 12, phare.z], [phare.x, phare.y + 14, phare.z], [0, 10, 0], [-90, 20, 40], 10, 34),
  ];
}

function trailerShots() {
  const c = FETE.concert;
  const { chateau } = FAR;
  return [
    shot('Parc Tourbillon', 'Un parc entier à parcourir', [-90, 95, 220], [-20, 70, 180], [0, 0, 0]),
    shot('Des manèges à la pelle', 'Des roues jusqu’à cent mètres de haut', [-60, 26, 120], [-70, 60, 70], [-135, 30, 40]),
    shot('Des lieux secrets', 'Une grotte, une île, des médaillons', [FETE.grotte.x + 34, 14, FETE.grotte.z + 22], [FETE.grotte.x + 24, 7, FETE.grotte.z + 4], [FETE.grotte.x, 3, FETE.grotte.z]),
    shot('Le lagon et ses spectacles', 'Drones, fontaines et feux', [30, 8, 24], [44, 20, -20], [LAGOON.x, 6, LAGOON.z]),
    shot('Des pistes et des sensations', 'Grand huit, skatepark, trampolines', [SKATE.x - 40, 30, SKATE.z + 40], [COASTER.x + 20, 34, COASTER.z + 40], [30, 4, 116]),
    shot('Des concerts et des parades', 'Toute la journée', [c.x + 26, 12, c.z - 28], [c.x - 10, 8, c.z - 22], [c.x, 3, c.z + 4]),
    shot('Des excursions', 'Le château, le phare et le village', [chateau.x - 60, chateau.y + 30, chateau.z + 90], [chateau.x - 10, chateau.y + 16, chateau.z + 66], [chateau.x, chateau.y + 6, chateau.z]),
    shot('Et jouez à deux', 'Parc Tourbillon', [0, 30, 90], [0, 60, 160], [0, 6, 0], [0, 10, 0], 7),
  ];
}

export class Cine {
  constructor(fete) {
    this.fete = fete;
    this.current = null;
    this.box = el(`<div id="cine" hidden><div class="titre" aria-live="polite"><h2></h2><p></p></div><div class="barre"></div><p class="aide"></p><div class="eclair"></div></div>`);
    document.body.append(this.box);
    this.h2 = this.box.querySelector('h2');
    this.p = this.box.querySelector('.titre p');
    this.bar = this.box.querySelector('.barre');
    this.help = this.box.querySelector('.aide');
    this.balloon = null;
    this.box.addEventListener('pointerdown', (e) => {
      if (this.current?.tapStops && !e.target.closest('button')) this.stop();
    });
  }
  get active() { return Boolean(this.current); }
  get modal() { return Boolean(this.current); }
  get music() { return this.current?.music ?? null; }
  get kind() { return this.current?.kind ?? null; }

  play({ kind, shots, loop = false, buttons = [], help = '', music = null, tapStops = false, stick = null, onStop = null, pose = null, onStep = null, pad = null }) {
    this.stop();
    this.current = { kind, shots, loop, music, tapStops, stick, onStop, pose, onStep, pad, i: 0, t: 0, fresh: true, free: !shots };
    this.box.dataset.kind = kind;
    this.box.hidden = false;
    document.body.classList.add('cine');
    this.help.textContent = help;
    this.setButtons(buttons);
    this.caption();
    this.fete.game.focus.reset();
    if (this.fete.game.padActive() && buttons.length) this.fete.game.focus.show();
    this.fete.game.snap();
  }
  setButtons(buttons) {
    this.bar.replaceChildren(...buttons.map((b) => {
      const node = el('<button type="button" class="chip"></button>');
      node.textContent = t(b.label);
      if (b.pressed !== undefined) node.setAttribute('aria-pressed', String(b.pressed));
      node.addEventListener('click', () => { node.blur(); b.run(); });
      return node;
    }));
  }
  caption(title, sub) {
    const s = this.current?.shots?.[this.current.i];
    this.h2.textContent = t(title ?? s?.title ?? '');
    this.p.textContent = t(sub ?? s?.sub ?? '');
    this.box.querySelector('.titre').hidden = !this.h2.textContent;
  }
  flash() {
    const f = this.box.querySelector('.eclair');
    f.classList.remove('vif');
    void f.offsetWidth;
    f.classList.add('vif');
  }
  stop() {
    const c = this.current;
    if (!c) return;
    this.current = null;
    this.box.hidden = true;
    this.bar.replaceChildren();
    document.body.classList.remove('cine');
    c.onStop?.();
    this.fete.game.focus.reset();
    this.fete.game.snap();
  }
  step(by) {
    const c = this.current;
    if (!c?.shots) return;
    const n = c.shots.length, i = c.i + by;
    if (i >= n && !c.loop) return this.stop();
    c.i = (i + n) % n;
    c.t = 0;
    c.fresh = true;
    this.caption();
  }
  update(dt, time) {
    const c = this.current;
    if (!c) return;
    c.t += dt;
    c.onStep?.(dt, time, c);
    if (this.current !== c) return;
    if (c.shots && c.t > c.shots[c.i].long) this.step(1);
  }
  pose(out, dt) {
    const c = this.current;
    out.up.set(0, 1, 0);
    out.stiff = 6;
    out.climb = 0;
    out.cut = c.fresh;
    c.fresh = false;
    if (c.pose) {
      c.pose(out, dt, c);
      return true;
    }
    const s = c.shots[c.i];
    const k = smooth(Math.min(1, reducedMotion ? 0.5 : c.t / s.long));
    mix(s.from, s.to, k, out.pos);
    mix(s.at, s.at2, k, out.target);
    out.fov = s.fov;
    out.stiff = 14;
    return true;
  }
  pad(gamepad, dt, cross) {
    const c = this.current, on = (b) => gamepad.pressed.has(b);
    if (c.pad) return c.pad(gamepad, dt, cross);
    if (on('b') || on('menu')) this.stop();
    else if (c.kind === 'contemplation') {
      if (cross === 'left' || on('lb')) this.step(-1);
      else if (cross === 'right' || on('rb') || on('a')) this.step(1);
    } else if (on('a') || on('y') || on('x')) this.stop();
    return true;
  }
  key(e) {
    const c = this.current;
    if (e.code === 'Escape') { this.stop(); return true; }
    if (c.kind === 'contemplation' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { this.step(e.code === 'ArrowLeft' ? -1 : 1); return true; }
    if (c.kind !== 'photo' && (e.code === 'Space' || e.code === 'Enter') && !(e.target instanceof HTMLButtonElement)) {
      if (c.kind === 'contemplation') this.step(1);
      else this.stop();
      return true;
    }
    return !['Tab', 'Enter', 'Space'].includes(e.code);
  }

  // ---------- 102. La bande-annonce ----------
  trailer() {
    const { game } = this.fete;
    this.play({ kind: 'annonce', shots: trailerShots(), music: 'finale', tapStops: true, help: t('Touchez l’écran ou appuyez sur un bouton pour reprendre') });
    game.fireworks.show(new THREE.Vector3(0, 0, -10));
  }

  // ---------- 114. La contemplation ----------
  contemplate() {
    this.play({
      kind: 'contemplation', shots: viewpoints().map((s) => ({ ...s, long: 14 })), loop: true, music: 'feerie',
      buttons: [
        { label: '‹ Précédent', run: () => this.step(-1) },
        { label: 'Suivant ›', run: () => this.step(1) },
        { label: 'Quitter', run: () => this.stop() },
      ],
    });
  }

  telescope() {
    const { phare } = FAR;
    // Du haut de la tour, un peu en avant de la lanterne, pour voir par-dessus les arbres.
    const k = 7 / (Math.hypot(phare.x, phare.z) || 1);
    const eye = [phare.x * (1 - k), phare.y + 38, phare.z * (1 - k)];
    this.play({ kind: 'longue-vue', shots: [shot('À la longue-vue', 'Le parc, vu du phare', eye, eye, [-100, 30, 50], [60, 5, -20], 11, 18)], help: t('Appuyez pour revenir'), tapStops: true });
  }

  // ---------- 101. L'arrivée en montgolfière ----------
  buildBalloon() {
    const g = new THREE.Group();
    const stripes = canvasTexture(256, 64, (c, w, h) => {
      const colors = ['#e2475f', '#fff7ef', '#ffc531', '#fff7ef', '#3f7fd8', '#fff7ef'];
      for (let i = 0; i < 12; i++) { c.fillStyle = colors[i % 6]; c.fillRect((i * w) / 12, 0, w / 12 + 1, h); }
    });
    const skin = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6 });
    const envelope = new THREE.Mesh(new THREE.SphereGeometry(3.6, 32, 24), skin);
    envelope.position.y = 8.2;
    envelope.scale.y = 1.12;
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 0.9, 2.2, 24, 1, true), skin);
    skirt.position.y = 4.5;
    g.add(envelope, skirt);
    const basket = group(g);
    put(basket, box(1.9, 0.12, 1.9), wood(), [0, 0.06, 0]);
    for (const [x, z, w, d] of [[0, 0.95, 1.9, 0.1], [0, -0.95, 1.9, 0.1], [0.95, 0, 0.1, 1.9], [-0.95, 0, 0.1, 1.9]]) put(basket, box(w, 0.85, d), paint('#b0763a', { rough: 1 }), [x, 0.52, z]);
    put(basket, box(2.06, 0.1, 2.06), gold(), [0, 0.96, 0]);
    for (const x of [-0.9, 0.9]) for (const z of [-0.9, 0.9]) beam(basket, [x, 0.95, z], [x * 0.95, 3.6, z * 0.95], 0.075, paint('#4a3a2a'), 6);
    put(basket, cyl(0.18, 0.22, 0.3, 10), paint('#7a7f8a', { metal: 0.8, rough: 0.3 }), [0, 3.2, 0]);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 10), new THREE.MeshBasicMaterial({ color: '#ffb52e', toneMapped: false }));
    flame.position.y = 3.95;
    g.add(flame);
    const riders = [new Passenger(), new Passenger()];
    applyStyle(basket);
    this.fete.game.scene.add(g);
    return { g, flame, riders };
  }
  arrive() {
    const { game } = this.fete;
    const { app, players, putAt, scene } = game;
    if (app.mode !== 'walk') game.setMode('walk');
    if (players[0].walk.course) this.fete.home();
    players.forEach((p, i) => {
      p.guest.leave();
      putAt(p.walk, -11 + i * 1.4, 81, Math.PI);
      p.walk.camPitch = 0.34;
    });
    this.balloon ??= this.buildBalloon();
    const b = this.balloon;
    scene.add(b.g);
    b.riders.forEach((rider, i) => {
      const who = players[i];
      if (!who) { rider.group.visible = false; return; }
      rider.sitOn(b.g, who.walk.hero.rider.look, 'bench');
      rider.group.position.set((i - (players.length - 1) / 2) * 0.8, 0.1, -0.2);
      rider.group.rotation.y = Math.PI;
    });
    const from = new THREE.Vector3(-46, 46, 168), to = new THREE.Vector3(-11, 0, 84);
    const hide = (visible) => players.forEach((p) => (p.walk.hero.group.visible = visible));
    const at = (time) => {
      const k = smooth(Math.min(1, time / 11));
      b.g.position.lerpVectors(from, to, k);
      b.g.position.y = from.y * (1 - k) * (1 - k * 0.3);
      if (time > 12.5) b.g.position.y += (time - 12.5) ** 2 * 2.2;
    };
    at(0);
    sound.whistle('bouche');
    this.play({
      kind: 'arrivee', music: 'feerie', tapStops: true, help: t('Appuyez pour passer'),
      pose: (out, dt, c) => {
        const landed = smooth(Math.min(1, Math.max(0, (c.t - 9) / 4)));
        const p = c.t < 12.5 ? b.g.position : to;
        out.pos.set(p.x + 9 - landed * 8, Math.max(5, p.y * 0.95 + 6 - landed * 2), p.z + 18 - landed * 8);
        out.target.set(p.x - 2 + landed * 2, p.y * 0.8 + 3.5 - landed * 1.5, p.z - 9 + landed * 2);
        out.fov = 58;
      },
      onStep: (dt, time, c) => {
        at(c.t);
        hide(c.t > 12);
        b.riders.forEach((r, i) => { if (c.t > 12) r.group.visible = false; else if (players[i]) { r.wave(); r.update(time); } });
        b.flame.visible = c.t < 11 ? Math.sin(time * 11) > -0.3 : c.t > 12.5;
        b.flame.scale.y = 1 + Math.sin(time * 23) * 0.3;
        if (c.t > 1.5 && !c.said) { c.said = true; this.caption('Bienvenue au Parc Tourbillon', 'Le parc est à vous'); }
        if (c.t > 12 && !c.down) { c.down = true; sound.cheer(); game.confetti.burst(to.clone().setY(3), 90, 6, 0.7); }
        if (c.t > 15.5) this.stop();
      },
      onStop: () => {
        hide(true);
        b.g.removeFromParent();
        this.fete.say(t('Tourbi vous attend sous le portique. Le guichet est juste à côté.'));
      },
    });
    this.caption('', '');
  }
}
