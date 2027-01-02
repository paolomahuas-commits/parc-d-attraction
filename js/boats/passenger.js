// Le promeneur, assis dans le bateau : il regarde le paysage et salue de temps en temps.
import { Humanoid } from '../humanoid.js';

// Les gestes à bord : leur durée en secondes.
const MOVES = {
  saisir: 0.45, lance: 0.5, bras: 1.8, baisse: 1.2, 'penche-left': 0.8, 'penche-right': 0.8, 'penche-up': 0.8, 'penche-down': 0.8,
  secousse: 0.6, debout: 2, ecartes: 1.8, pousse: 0.9, salto: 1.1, vrille: 1, freine: 1.3, derape: 1.3, couche: 1.8, yeux: 2, lanterne: 2.4, jumelles: 3,
};

// La hauteur de la carabine, selon la position de tir.
export const AIM = { 'tir-couche': 0.34, 'tir-assis': 0.78, 'tir-genou': 1.02, 'tir-debout': 1.38, 'tir-pied': 1.38 };

export class Passenger {
  constructor() {
    this.body = new Humanoid({ scale: 0.94, outline: 0.009 });
    this.group = this.body.group;
    this.group.userData.guest = true;
    this.pose = 'sit';
  }

  // S'installe dans un manège : « pose » vaut sit, straddle (à califourchon), car, slide, hang, fly
  // ou stand (debout, les mains au bord d'une nacelle).
  sitOn(seat, look, pose = 'sit') {
    this.settle();
    this.group.rotation.set(0, 0, 0);
    this.body.restyle(look);
    this.pose = pose;
    this.group.position.set(0, 0, 0);
    this.group.visible = true;
    seat.add(this.group);
  }

  // Monte à bord, avec l'allure choisie pendant la promenade.
  board(rig, look) {
    this.pose = 'sit';
    this.body.restyle(look);
    const [x, , z] = rig.seat;
    this.group.position.set(x, 0.22, z);
    rig.group.add(this.group);
  }

  wave() { this.asked = true; }
  cheer() { this.hurray = true; }
  move(name) { if (MOVES[name]) this.wanted = name; }

  // Le geste en cours, appliqué par-dessus la position assise.
  gesture(time) {
    if (this.wanted) {
      this.settle();
      this.motion = { name: this.wanted, from: time, home: { p: this.group.position.clone(), r: this.group.rotation.clone() } };
      this.wanted = null;
    }
    const m = this.motion;
    if (!m) return;
    const span = MOVES[m.name], k = (time - m.from) / span;
    if (k >= 1 || k < 0) return this.settle();
    const h = this.body, name = m.name, bump = Math.sin(Math.PI * k);
    const both = (fn) => { for (let i = 0; i < 2; i++) fn(i, i ? 1 : -1); };
    const seated = (lean, tilt = 0) => {
      h.posture(0.5, 0, -0.06 + lean, 0, tilt);
      both((i, s) => (h.foot(i, s * 0.13, 0.02, 0.46, 0.15), h.hold(i, s * 0.17, 0.66, 0.3)));
    };
    if (name === 'saisir') h.hand(1, 0.25, 1.05 + bump * 0.25, 0.3 + bump * 0.3);
    else if (name === 'lance') h.hand(1, 0.3, 1.55 - k * 0.6, -0.15 + k * 0.8);
    else if (name === 'bras') both((i, s) => h.hand(i, s * (0.3 + Math.sin(time * 11 + i) * 0.06), 1.45, 0.06));
    else if (name === 'baisse' || name === 'penche-down') seated(0.95 * Math.min(1, bump * 1.8));
    else if (name === 'penche-left') seated(0, -0.6 * bump);
    else if (name === 'penche-right') seated(0, 0.6 * bump);
    else if (name === 'penche-up') seated(-0.4 * bump);
    else if (name === 'secousse') seated(-0.15 * bump, Math.sin(time * 32) * 0.25 * bump);
    else if (name === 'debout') {
      const up = Math.min(1, bump * 2.2);
      h.posture(0.5 + 0.4 * up, 0.04 * up, 0.05, 0, 0);
      both((i, s) => (h.foot(i, s * 0.24, 0.05, 0.18, 0.5), h.hand(i, s * (0.3 + 0.4 * up), 0.75 + 0.7 * up, 0.08)));
    } else if (name === 'ecartes') both((i, s) => h.hand(i, s * (0.3 + 0.5 * Math.min(1, bump * 2)), 1.2, 0.08));
    else if (name === 'pousse') h.hand(0, -(0.25 + 0.55 * bump), 0.95, 0.15);
    else if (name === 'freine') {
      seated(-0.45 * Math.min(1, bump * 2));
      both((i, s) => h.hold(i, s * 0.2, 0.82, 0.42));
    } else if (name === 'derape') seated(0.1, Math.sin(k * Math.PI * 3) * 0.55 * bump);
    else if (name === 'couche') {
      h.posture(0.45, 0, -0.95 * Math.min(1, bump * 2.4), 0, 0);
      both((i, s) => (h.foot(i, s * 0.13, 0.22, 0.8, 0.1), h.hand(i, s * 0.3, 0.9, -0.2)));
    } else if (name === 'yeux') both((i, s) => h.hand(i, s * 0.07, 1.34, 0.22));
    else if (name === 'lanterne') h.hand(1, 0.3, 1.25, 0.45);
    else if (name === 'jumelles') both((i, s) => h.hold(i, s * 0.08, 1.33, 0.26));
    else if (name === 'salto' || name === 'vrille') {
      const turn = (k * k * (3 - 2 * k)) * Math.PI * 2;
      both((i, s) => h.hand(i, s * 0.55, 1.25, 0.1));
      this.group.rotation.copy(m.home.r);
      this.group.position.copy(m.home.p);
      if (name === 'vrille') this.group.rotation.y += turn;
      else {
        // Autour du ventre, et non des pieds.
        this.group.rotation.x += turn;
        this.group.position.y += 0.75 * (1 - Math.cos(turn)) + bump * 0.7;
        this.group.position.z -= 0.75 * Math.sin(turn);
      }
    }
  }

  // Debout : les mains au bord, et un grand signe quand on le demande.
  standing(time) {
    const h = this.body, hello = time < (this.until ?? 0);
    h.posture(0.9, 0, 0, 0, 0);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      h.foot(i, s * 0.14, 0.05, 0.03, 0.15);
      h.hold(i, s * 0.3, 1.02, 0.34);
    }
    if (hello) h.hand(1, 0.45 + Math.sin(time * 10) * 0.12, 1.62, 0.18);
    if (time < (this.armsUp ?? 0)) for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * (0.38 + Math.sin(time * 11 + i) * 0.06), 1.72, 0.08);
    h.neck.rotation.set(Math.sin(time * 0.31) * 0.08 + 0.12, Math.sin(time * 0.6) * 0.6, 0);
    h.blink(time, 0);
  }

  // Debout sur ses pieds : au repos, ou en patinant une jambe après l'autre.
  upright(time) {
    const h = this.body, skate = this.pose === 'patin', dt = Math.min(0.05, Math.max(0, time - (this.last ?? time)));
    this.last = time;
    if (skate) this.skating(h, dt);
    else {
      const sway = Math.sin(time * 1.3) * 0.02;
      h.posture(0.9, 0, 0, sway, sway);
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1;
        h.foot(i, s * 0.13, 0.04, i ? 0.05 : -0.02, 0.1);
        h.hand(i, s * 0.28, 0.78, 0.04);
      }
    }
    if (time < (this.armsUp ?? 0)) for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * 0.4, 1.75, 0.05);
    h.neck.rotation.set(0, 0, 0);
    h.blink(time, 0);
    this.gesture(time);
  }

  // La foulée du patineur : une jambe pousse en arrière et vers l'extérieur, revient au-dessus de la glace,
  // pendant que l'autre glisse, fléchie ; les bras balancent à l'opposé. « effort » : de 0 (on se laisse glisser) à 1.
  skating(h, dt) {
    const v = this.speed ?? 0, want = this.effort ?? 1, e = (this.push = (this.push ?? 1) + (want - (this.push ?? 1)) * Math.min(1, dt * 3)) * Math.min(1, v / 1.6);
    this.gait = (this.gait ?? 0) + dt * (3.1 + Math.min(8, v) * 0.5);
    const beat = Math.sin(this.gait), sway = beat * e;
    h.posture(0.87 - 0.05 * e, 0, 0.1 + 0.2 * e, -sway * 0.13, sway * 0.11);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, u = beat * s, out = Math.max(0, u) * e, back = Math.cos(this.gait) * s < 0 ? 1 : 0;
      h.foot(i, s * (0.1 + out * 0.3), 0.04 + out * 0.15 * back * Math.abs(Math.cos(this.gait)), (i ? 0.1 : -0.06) * (1 - e) + 0.05 * e - out * 0.4, 0.1 + out * 0.5);
      h.hand(i, s * (0.3 + 0.1 * e), 0.9 + 0.1 * e + Math.abs(u) * 0.08 * e, 0.1 + u * 0.34 * e);
    }
  }

  // À pied : la foulée suit « speed » ; « raquettes » lève haut les genoux, sans courir.
  striding(time) {
    const h = this.body, v = this.speed ?? 0, slow = this.pose === 'raquettes';
    this.gait = (this.gait ?? 0) + Math.min(0.05, Math.max(0, time - (this.last ?? time))) * (slow ? 3 + v : 3.5 + v * 1.15) * Math.min(1, v);
    this.last = time;
    h.walk(this.gait, slow ? Math.min(0.5, v / 9) : Math.min(1, v / 6), time);
    if (time < (this.armsUp ?? 0)) for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * 0.4, 1.75, 0.05);
    h.blink(time, 0);
  }

  // Au tir : couché, assis, à genoux, debout, ou sur un pied, la carabine à l'épaule.
  aiming(time) {
    const h = this.body, [y, lean, feet, z = 0] = {
      'tir-couche': [0.17, 1.32, [[-0.2, 0.05, -0.8], [0.2, 0.05, -0.8]], -0.35], 'tir-assis': [0.2, 0.12, [[-0.24, 0.05, 0.5], [0.24, 0.05, 0.5]]], 'tir-genou': [0.5, 0.08, [[-0.14, 0.05, 0.3], [0.14, 0.06, -0.38]]],
      'tir-debout': [0.88, 0.04, [[-0.16, 0.05, 0.14], [0.16, 0.05, -0.12]]], 'tir-pied': [0.88, 0.06, [[-0.03, 0.05, 0.02], [0.16, 0.36, -0.22]]],
    }[this.pose];
    h.posture(y, z, lean, 0, 0);
    const up = AIM[this.pose];
    feet.forEach((at, i) => h.foot(i, ...at, 0.4));
    h.hold(0, 0.02, up - 0.05, 0.6);
    h.hold(1, 0.13, up - 0.07, 0.3);
    h.neck.rotation.set(this.pose === 'tir-couche' ? -1.15 : -0.05, 0, 0);
    h.blink(time, 0);
  }

  // Sur un vélo : « crank » est l'angle du pédalier.
  pedalling(time) {
    const h = this.body, t = this.crank ?? 0;
    h.posture(0.99 + Math.sin(t * 2) * 0.008, -0.23, 0.46, 0, Math.sin(t) * 0.02);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      h.foot(i, s * 0.13, 0.38 + Math.cos(t + i * Math.PI) * 0.16, -0.07 + Math.sin(t + i * Math.PI) * 0.16);
      h.hold(i, s * 0.24, 1.06, 0.34);
    }
    if (time < (this.armsUp ?? 0)) h.hand(1, 0.4, 1.7, 0.1);
    h.neck.rotation.set(-0.3, 0, 0);
    h.blink(time, 0);
  }

  // Sur les skis et la planche : genoux pliés, en boule pour filer, ou couché sur l'air.
  sliding(time) {
    const h = this.body, pose = this.pose, tuck = pose === 'tuck', fly = pose === 'vol', surf = pose === 'surf';
    h.posture(tuck ? 0.55 : fly ? 0.84 : 0.74, tuck ? 0.1 : 0.02, tuck ? 0.75 : fly ? 0.85 : surf ? 0.12 : 0.3, 0, 0);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      h.foot(i, s * (surf ? 0.3 : 0.16), 0.05, 0.03, surf ? 0.35 : 0.05);
      if (tuck) h.hand(i, s * 0.16, 0.62, 0.46);
      else if (fly) h.hand(i, s * 0.34, 0.74, -0.22);
      else if (surf) h.hand(i, s * (0.56 + Math.sin(time * 3 + i) * 0.04), 1.05, 0.08);
      else h.hand(i, s * 0.34, 0.86, 0.34);
    }
    if (time < (this.armsUp ?? 0)) for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * 0.4, 1.7, 0.08);
    h.neck.rotation.set(tuck ? -0.5 : -0.15, 0, 0);
    h.blink(time, 0);
  }

  settle() {
    const m = this.motion;
    if (!m) return;
    this.group.position.copy(m.home.p);
    this.group.rotation.copy(m.home.r);
    this.motion = null;
  }
  // Peur dans la chute, fou rire dans les tasses : le visage, et parfois les bras.
  react(kind) {
    this.body.express(kind, kind === 'rire' ? 3.2 : 2.4);
    if (kind === 'peur' || kind === 'joie') this.hurray = true;
    if (kind === 'rire') this.giggle = true;
  }

  update(time) {
    const h = this.body, pose = this.pose;
    // « banc » : le vrai banc du parc, assise à 45 cm, cuisses posées dessus et pieds au sol.
    const low = pose === 'banc', slide = pose === 'slide', bench = low || pose === 'bench';
    // Un signe de la main demandé dure deux secondes.
    if (this.asked) { this.asked = false; this.until = time + 2; }
    if (this.hurray) { this.hurray = false; this.armsUp = time + 3; }
    if (this.giggle) { this.giggle = false; this.laughing = time + 3; }
    const shake = time < (this.laughing ?? 0) ? Math.sin(time * 14) * 0.07 : 0;
    if (pose === 'stand') return this.standing(time);
    if (pose === 'ski' || pose === 'surf' || pose === 'tuck' || pose === 'vol') return this.sliding(time);
    if (pose === 'idle' || pose === 'patin') return this.upright(time);
    if (pose === 'course' || pose === 'raquettes') return this.striding(time);
    if (pose === 'velo') return this.pedalling(time);
    if (AIM[pose]) return this.aiming(time);
    h.posture(slide ? 0.42 : low ? 0.615 : bench ? 0.68 : 0.5, low ? 0.08 : 0, (slide ? -0.35 : pose === 'straddle' ? 0.08 : -0.06) + shake, 0, 0);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      if (pose === 'straddle') {
        h.foot(i, s * 0.33, 0.05, 0.1, 0.7);
        h.hold(i, s * 0.06, 0.82, 0.36);
      } else if (pose === 'car') {
        h.foot(i, s * 0.13, 0.12, 0.62, 0.2);
        h.hold(i, s * 0.15, 0.74, 0.4);
      } else if (pose === 'hang') {
        // Les pieds dans le vide, les mains à la barre au-dessus de la tête.
        h.foot(i, s * 0.14, -0.22 + Math.sin(time * 2.3 + i * 2) * 0.05, 0.12 + Math.sin(time * 1.7 + i) * 0.08, 0.1);
        h.hold(i, s * 0.2, 1.42, 0.04);
      } else if (pose === 'fly') {
        // En étoile, pour flotter sur l'air.
        h.foot(i, s * 0.34, -0.12 + Math.sin(time * 9 + i) * 0.03, -0.12, 0.4);
        h.hand(i, s * (0.62 + Math.sin(time * 8 + i * 2) * 0.03), 1.22, 0.14);
      } else if (slide) {
        h.foot(i, s * 0.13, 0.2, 0.74, 0.1);
        h.hand(i, s * (0.3 + Math.sin(time * 12 + i) * 0.04), 1.3, 0.05); // les bras en l'air
      } else {
        h.foot(i, s * 0.13, 0.02, low ? 0.52 : 0.46, 0.15);
        // Au manège, on se tient à la barre ; sur un banc, les mains se posent.
        if (bench) h.hand(i, s * 0.17, low ? 0.69 : 0.79, low ? 0.31 : 0.27);
        else h.hold(i, s * 0.17, 0.62, 0.27);
      }
    }
    // Un petit signe de la main toutes les vingt secondes.
    const asked = time < (this.until ?? 0) ? 1 : 0;
    const wave = asked || (pose === 'car' || slide || pose === 'hang' || pose === 'fly' ? 0 : Math.max(0, Math.min(1, 2.2 - Math.abs((time % 20) - 16))));
    if (wave > 0) h.hand(1, 0.17 + wave * (0.28 + Math.sin(time * 10) * 0.1), (low ? 0.69 : bench ? 0.79 : 0.62) + wave * 0.72, 0.27 - wave * 0.1);
    // Les deux bras en l'air, le temps d'un cri de joie.
    if (time < (this.armsUp ?? 0)) for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * (0.34 + Math.sin(time * 11 + i) * 0.06), 1.34, 0.08);
    h.neck.rotation.set(Math.sin(time * 0.31) * 0.08, Math.sin(time * 0.23) * 0.55 + Math.sin(time * 0.57) * 0.2, 0);
    this.gesture(time);
    h.blink(time, time < (this.armsUp ?? 0) || slide || this.motion ? 1 : 0);
  }
}
