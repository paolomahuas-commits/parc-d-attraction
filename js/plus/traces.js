// Les tracés des nouveaux circuits du parc, en coordonnées du parc. Ils servent à la fois à bâtir
// les manèges et à dégager les arbres sur leur passage.
import { Builder, FLAG } from '../track.js';

const { STATION, LIFT, GLIDE, BRAKE } = FLAG;

// ---------- Les figures ajoutées aux grands parcours ----------
// Chacune part d'un point et y revient, plus bas : on en enfile autant que l'on veut en plein ciel,
// au-dessus du circuit, sans changer la suite. « side » : du côté où la place est libre.
export const FIGURES = [
  { name: 'un peu de tout' },
  { name: 'spirales', drop: 9, add: (b, side) => b.turn(side * 360, 12, -9, 46) },
  { name: 'grands huit', drop: 12, add: (b, side) => b.turn(side * 360, 12, -6, 44).turn(side * 360, 8, -6, 50) },
  // Deux demi-tours inégaux décalent la voie d'un pas ; le looping la remet en place.
  { name: 'loopings', drop: 15, add: (b, side) => b.turn(side * 180, 12, -7.5, 46).turn(side * 180, 10.2, -7.5, 46).loop(5, -side * 3.6) },
  // Une ronde de bosses : trois montagnes russes sur un même cercle.
  { name: 'bosses', drop: 9, add: (b, side) => b.planar(2 * Math.PI * 14, side * 2 * Math.PI, (t) => -9 * t * t * (3 - 2 * t) + 5 * Math.sin(Math.PI * 3 * t) ** 2 * Math.sin(Math.PI * t), 0.5, FLAG.FREE) },
];
const extras = (n, style) => Array.from({ length: n - 1 }, (_, i) => FIGURES[style || [4, 3, 1, 2][i % 4]]);
const climb = (list) => list.reduce((sum, e) => sum + e.drop, 0);

// Le grand huit à loopings qui fait le tour de la fête (proposition 52).
export function grand(size = 1, style = 0) {
  const more = extras(size, style);
  const b = new Builder(-44, 1.6, 80, 90).mark('quai').straight(16, 0, STATION).mark('montee').straight(52, 30 + climb(more), LIFT)
    .mark('crete').turn(90, 22, 0, 30);
  for (const e of more) e.add(b, -1);
  b.mark('plongeon').straight(28, -28).loop(10, -6).mark('lagon').hill(30, 10)
    .straight(10, 2).turn(90, 18, 2, 40).mark('place').straight(20, 9).corkscrew(32, 3.5).straight(4, 1)
    .mark('village').turn(90, 40, 0, 30).turn(-360, 14, -9, 48).mark('retour').straight(26, -4).straight(24, -3.4)
    .turn(90, 18, 0.4, 35, BRAKE);
  return b.open();
}

// Le grand huit suspendu, les pieds dans le vide (proposition 61).
export function faucon(size = 1, style = 0) {
  const more = extras(size, style);
  const b = new Builder(-104, 6, -104, 270).mark('quai').straight(12, 0, STATION).mark('montee').straight(30, 16 + climb(more), LIFT)
    .mark('crete').turn(-180, 9, 0, 35);
  for (const e of more) e.add(b, 1);
  b.straight(20, -15).loop(6, 4).straight(8).turn(180, 7, 0, 45)
    .corkscrew(22, 2.2).turn(180, 4.5, 3, 50).hill(18, 4).straight(18, -2)
    .turn(-90, 8, -1, 40).straight(11).turn(-90, 8, -1, 30, BRAKE);
  return b.open();
}

// Le rafting : un canal qui tourne, des tourbillons et la grande éclaboussure (proposition 56).
export function rafting() {
  const b = new Builder(116, 0.8, -108, 270).mark('quai').straight(8, 0, STATION).mark('tapis').straight(16, 7, LIFT);
  b.mark('riviere').bend(-90, 8, 0, 4.5).glide(12, -0.8, 4.5).bend(-90, 10, -0.6, 5)
    .mark('tourbillon').bend(-360, 6, -2.3, 4.2).glide(11, -0.3, 6).glide(11, -0.3, 6).bend(-90, 10, 0, 6.5)
    .mark('chute').straight(14, -2.9).mark('splash').bend(-90, 6, 0, 5).glide(4, 0, 3);
  return b.open();
}

// Le toboggan aquatique géant, en bouée (proposition 57).
export function aquagliss(times = 1) {
  // Chaque longueur de plus ajoute deux spirales, et la tour grandit d'autant.
  const b = new Builder(147, 15.4 + 12.4 * (times - 1), -111, 90).mark('depart').straight(3, -0.3);
  for (let i = 0; i < times; i++) b.turn(-360, 6, -6.4, 30).turn(-360, 6, -6, 34);
  return b.mark('bassin').straight(9, -2.3).open();
}

// Le train fantôme (proposition 53) : deux chemins au choix à l'aiguillage, des zigzags dans le noir,
// puis une montée lente avant la chute vers la sortie.
export function fantome(way = 0) {
  const b = new Builder(-55, 0.35, -2.5, 90).mark('quai').straight(8, 0, STATION).mark('entree').glide(5, 0, 2.6)
    .bend(90, 3, 0, 2.6).glide(4, 0, 2.4).mark('aiguillage');
  // Un zigzag : un écart d'un côté, puis retour, sans changer de cap.
  const wiggle = (side) => [-1, 1, 1, -1].forEach((turn) => b.bend(turn * side * 40, 2, 0, 2.8));
  if (way) {
    b.glide(2, 0, 2.6).bend(90, 3.5, 0, 2.6);
    wiggle(1);
    b.glide(0.86, 0, 2.6).bend(90, 1.5, 0, 2.4).bend(-90, 1.5, 0, 2.4).glide(0.5, 0, 2.4);
  } else {
    b.bend(90, 2.5, 0, 2.6);
    wiggle(1);
    wiggle(-1);
    b.glide(0.22, 0, 2.6);
  }
  // Le détour : deux épingles dans la pièce du milieu, avant la montée et la chute.
  b.mark('jonction').glide(0.6, 0, 2.2).bend(90, 1.15, 0, 2).bend(90, 1.15, 0, 2)
    .mark('detour').glide(5.6, 0, 2.2).bend(-90, 1, 0, 2).bend(-90, 1, 0, 2)
    .mark('retour').glide(5, 0, 2.2).glide(3, 1, 1.5).mark('sommet').bend(90, 2, 0, 1.6).mark('chute').glide(2.2, -1, 7).bend(90, 1, 0, 2.6).glide(1, 0, 2.6);
  return b.open(0.25);
}

// La chasse aux cibles : un wagonnet qui serpente dans le décor du Far West (proposition 78).
export function cibles() {
  const b = new Builder(131, 0.6, 96, 90).mark('quai').straight(8, 0, STATION).glide(10, 0, 2.8)
    .bend(-90, 4, 0, 2.8).glide(6, 0, 2.8).bend(-90, 4, 0, 2.8).glide(18, 0, 2.8).bend(90, 4, 0, 2.8).glide(6, 0, 2.8)
    .bend(90, 4, 0, 2.8).glide(18, 0, 2.8).bend(-90, 3, 0, 2.6).glide(2, 0, 2.6).bend(-90, 3, 0, 2.6).glide(24, 0, 2.6)
    .bend(-90, 6, 0, 2.6).glide(24, 0, 2.6).bend(-90, 6, 0, 2.6).glide(6, 0, 2.6);
  return b.open(0.25);
}

export const GROUND_TRACKS = () => [grand(), faucon(), rafting(), aquagliss()];
