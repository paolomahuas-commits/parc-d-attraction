// Le train : cinq wagons et leurs passagers, en version réaliste et dessin animé.
import { THREE, RoundedBoxGeometry, mat, mesh, rng } from '../core.js';
import { realCar, realRider } from '../models.js';
import { settings } from '../core.js';
import { dressCar } from './costumes.js';

export const CARS = 5;
export const CAR_GAP = 2.35;

function basis(q, t, u) {
  const x = new THREE.Vector3().crossVectors(u, t);
  return q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u, t));
}

export class Train {
  constructor(theme) {
    this.theme = theme;
    this.group = new THREE.Group();
    this.povFrame = false;
    this.povFrame2 = false; // à deux : le second joueur regarde lui aussi à bord
    this.pov = [false, false];
    const r = rng(theme.seed);
    const body = new RoundedBoxGeometry(1.55, 0.72, 2.05, 4, 0.3);
    const seatBack = new RoundedBoxGeometry(1.4, 0.85, 0.26, 3, 0.12);
    const wheel = new THREE.CylinderGeometry(0.17, 0.17, 0.14, 12).rotateZ(Math.PI / 2);
    const dark = mat('#2c2752', { realColor: '#1d1d20', rough: 0.5, metal: 0.3 });
    const white = mat('#ffffff', { realColor: '#e4e0da', rough: 0.3 });
    const torso = new THREE.CapsuleGeometry(0.21, 0.32, 4, 10);
    const head = new THREE.SphereGeometry(0.23, 16, 12);
    const hair = new THREE.SphereGeometry(0.245, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52).rotateX(-0.35);
    const arm = new THREE.CapsuleGeometry(0.075, 0.42, 3, 8).translate(0, -0.27, 0);
    const eye = new THREE.SphereGeometry(0.038, 8, 6);
    const skins = ['#ffd2ae', '#e8ac7e', '#a96f4a', '#f7c59f'];
    const shirts = ['#4aa8ff', '#9b7bff', '#ff7a45', '#12b5a5', '#ff4f8b', '#8fd14f'];
    const hairs = ['#5a3420', '#1f1a22', '#f0b43c', '#c2502a', '#7a4ad0'];
    const pick = (a) => a[Math.floor(r() * a.length)];
    this.cars = [];
    const real = theme.real;
    for (let k = 0; k < CARS; k++) {
      const car = new THREE.Group();
      this.group.add(car);
      // Deux habillages : le wagon dessin animé et le wagon réaliste, un seul est visible.
      const toonBody = new THREE.Group(), realBody = new THREE.Group();
      toonBody.userData.toonOnly = true;
      realBody.userData.realOnly = true;
      toonBody.visible = settings.style === 'toon';
      realBody.visible = settings.style === 'real';
      car.add(toonBody, realBody);
      const paint = mat(this.theme.cars[k % this.theme.cars.length], { rough: 0.25, metal: 0.35 });
      mesh(body, paint, { parent: toonBody, pos: [0, 0.48, 0], outline: 0.045 });
      mesh(seatBack, paint, { parent: toonBody, pos: [0, 1.02, -0.62], outline: 0.035 });
      mesh(new THREE.BoxGeometry(1.3, 0.08, 0.08), dark, { parent: toonBody, pos: [0, 1.02, 0.36] });
      for (const x of [-0.72, 0.72]) for (const z of [-0.68, 0.68]) mesh(wheel, dark, { parent: toonBody, pos: [x, 0.12, z] });
      if (k === 0 && !theme.train) {
        // La voiture de tête a une frimousse.
        mesh(new THREE.SphereGeometry(0.72, 24, 16).scale(1.05, 0.72, 0.9), paint, { parent: toonBody, pos: [0, 0.55, 0.95], outline: 0.045 });
        for (const x of [-0.3, 0.3]) {
          mesh(new THREE.SphereGeometry(0.19, 16, 12), white, { parent: toonBody, pos: [x, 1.0, 1.38] });
          mesh(new THREE.SphereGeometry(0.09, 10, 8), dark, { parent: toonBody, pos: [x, 1.0, 1.54] });
        }
        mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 20, Math.PI).rotateZ(Math.PI), dark, { parent: toonBody, pos: [0, 0.57, 1.61] });
      }
      // Les trains costumés ont leur propre tête : le museau du wagon réaliste la traverserait.
      realBody.add(realCar(k === 0 && !theme.train, real.paint, real.accent));
      const riders = [];
      for (const x of [-0.36, 0.36]) {
        const person = new THREE.Group();
        person.position.set(x, 0, -0.18);
        toonBody.add(person);
        const shirt = mat(pick(shirts)), skin = mat(pick(skins), { realColor: undefined, rough: 0.8 });
        mesh(torso, shirt, { parent: person, pos: [0, 1.08, 0] });
        mesh(head, skin, { parent: person, pos: [0, 1.61, 0], outline: 0.025 });
        mesh(hair, mat(pick(hairs), { rough: 0.9 }), { parent: person, pos: [0, 1.65, 0] });
        for (const ex of [-0.08, 0.08]) mesh(eye, dark, { parent: person, pos: [ex, 1.63, 0.215], cast: false });
        const arms = [-1, 1].map((side) => {
          const pivot = new THREE.Group();
          pivot.position.set(side * 0.24, 1.3, 0);
          pivot.rotation.set(-1.1, 0, side * 0.1);
          person.add(pivot);
          mesh(arm, shirt, { parent: pivot });
          mesh(new THREE.SphereGeometry(0.09, 8, 6), skin, { parent: pivot, pos: [0, -0.56, 0] });
          return pivot;
        });
        const human = realRider(r);
        human.group.position.set(x, 0, -0.18);
        realBody.add(human.group);
        riders.push({ arms: [arms, human.arms], persons: [person, human.group], human, lag: r() * 0.5, phase: r() * 6 });
      }
      this.cars.push({ car, riders, joy: 0, show: dressCar(theme.train, car, k, CARS, theme.costume) });
    }
    // Le siège du joueur en vue « À bord » : avant gauche du premier wagon.
    this.own = this.cars[0].riders[1].human;
    // Celui du second joueur : juste à côté.
    this.own2 = this.cars[0].riders[0].human;
  }

  // « at » donne la position et l'orientation de la voie à une distance donnée.
  place(at, s, v, dt, time) {
    this.cars.forEach((c, k) => {
      const f = at(s - k * CAR_GAP);
      c.car.position.copy(f.p).addScaledVector(f.u, 0.12);
      basis(c.car.quaternion, f.t, f.u);
      c.show?.(time, v, s - k * CAR_GAP);
      const thrill = f.t.y < -0.25 || f.u.y < 0.35 || (v > 17 && f.t.y < 0.05) ? 1 : 0;
      c.joy += (thrill - c.joy) * Math.min(1, dt * 5);
      for (const rider of c.riders) {
        const j = Math.max(0, c.joy - rider.lag * 0.3);
        for (const arms of rider.arms) {
          arms.forEach((arm, i) => {
            arm.rotation.x = -1.1 - j * 1.85 + Math.sin(time * 11 + rider.phase + i) * 0.18 * j;
            arm.rotation.z = (i ? 1 : -1) * (0.1 + j * 0.3);
          });
        }
        if (rider.human === this.own || rider.human === this.own2) {
          const pov = rider.human === this.own ? this.povFrame : this.povFrame2;
          rider.human.arms.forEach((arm, i) => {
            arm.position.set((i ? 1 : -1) * 0.215, pov ? 1.04 : 1.065, pov ? 0.0 : -0.17);
            if (pov) arm.rotation.x = -1.1 - j * 1.15 + Math.sin(time * 9 + i * 3) * 0.12 * j;
          });
        }
        const bounce = Math.abs(Math.sin(time * 7 + rider.phase)) * 0.05 * j;
        for (const person of rider.persons) person.position.y = bounce;
        rider.human.mouth.scale.set(1 + j * 0.25, 1 + j * 2.6, 1); // bouche grande ouverte dans les descentes
      }
    });
    this.pov = [this.povFrame, this.povFrame2];
    this.reveal(0);
    this.povFrame = this.povFrame2 = false;
  }

  // À bord, on ne dessine pas son propre corps, seulement ses bras.
  // « seat » est la place de celui dont on dessine la vue : il voit son voisin en entier.
  // « -1 » : une vue commune, prise entre les deux sièges, qui n'en dessine aucun.
  reveal(seat) {
    [this.own, this.own2].forEach((human, i) => (human.body.visible = human.mouth.visible = !(this.pov[i] && (seat === i || seat < 0))));
  }
}
