// Le promeneur, assis dans le bateau : il regarde le paysage et salue de temps en temps.
import { Humanoid } from '../humanoid.js';

export class Passenger {
  constructor() {
    this.body = new Humanoid({ scale: 0.94, outline: 0.009 });
    this.group = this.body.group;
    this.group.userData.guest = true;
    this.pose = 'sit';
  }

  // S'installe dans un manège : « pose » vaut sit, straddle (à califourchon), car, slide, hang ou fly.
  sitOn(seat, look, pose = 'sit') {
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
    h.blink(time, time < (this.armsUp ?? 0) || slide ? 1 : 0);
  }
}
