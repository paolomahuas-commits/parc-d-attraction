// Les huit premiers voyages : chacun part d'une gare et arrive dans une autre, après une à trois minutes.
import { Builder, FLAG } from '../track.js';

const station = (y) => new Builder(0, y, 0, 0).straight(18, 0, FLAG.STATION);
const lift = (b, len, rise) => b.straight(len, rise, FLAG.LIFT);

export function nuages() {
  const b = lift(station(12).mark('lift'), 95, 52).mark('sea')
    .glide(60, 0, 12).bend(70, 40, 0, 11).bend(-70, 40, 0, 11).mark('isles')
    .glide(45, -5, 11).bend(-65, 45, 2, 11).glide(50, 0, 11).bend(65, 45, 0, 11).glide(30, 3, 9)
    .mark('dive').straight(62, -50).loop(10, 5).straight(10).hill(34, 9)
    .turn(60, 32, 4, 45).turn(-60, 32, 0, 45).mark('climb');
  lift(b, 70, 42).mark('balloons')
    .glide(40, 0, 10).slalom(50, 34, 3, 10).glide(30, 0, 10)
    .mark('castle').bend(-90, 30, 3, 10).turn(-360, 24, -14, 38).bend(90, 34, 0, 11)
    .mark('rainbow').glide(70, 0, 13).glide(70, 0, 13)
    .mark('plunge').straight(68, -54).corkscrew(40, 4).camel(90, 9, 3)
    .turn(50, 40, 0, 35).turn(-50, 40, 0, 35).mark('home').glide(60, 4, 11).bend(40, 60, 0, 10).bend(-40, 60, 0, 10).glide(40, -4, 9);
  return b.arrive();
}

export function ocean() {
  const b = station(6).mark('pier').glide(30, 0, 8);
  lift(b, 30, 9).mark('splash').straight(50, -22).glide(30, -8, 13)
    .mark('reef').glide(50, -4, 9).bend(60, 50, -2, 9).glide(40, 0, 9).bend(-120, 45, 0, 9).glide(50, 2, 9).bend(60, 50, 0, 9)
    .mark('kelp').glide(30, -5, 11).slalom(60, 26, 4, 11).glide(40, -3, 11)
    .mark('tunnel').glide(60, 0, 10).bend(45, 60, 0, 10).glide(40, 0, 10).bend(-45, 60, 0, 10)
    .mark('whales').glide(60, 0, 8).bend(-80, 60, 0, 8).glide(50, 0, 8).bend(80, 60, 0, 8).glide(50, 0, 8)
    .mark('abyss').straight(55, -24).glide(30, 0, 13).loop(8, 5).bend(70, 34, 0, 10).bend(-70, 34, 0, 10).glide(70, 0, 10).turn(360, 20, -8, 30).glide(50, 0, 11)
    .mark('wreck').glide(60, 0, 9).bend(50, 50, 4, 9).bend(-50, 50, 4, 9).glide(50, 4, 10);
  lift(b, 130, 67).mark('surface').glide(30, 0, 14).straight(40, -14).camel(70, 6, 3).glide(40, 0, 10).bend(45, 45, 0, 9).bend(-45, 45, 0, 9);
  return b.arrive();
}

export function espace() {
  const b = station(10).mark('base').glide(40, 0, 7).glide(60, 0, 30).mark('launch').glide(80, 20, 30)
    .mark('earth').glide(60, 0, 12).bend(75, 70, 0, 11).glide(40, 0, 11).bend(-75, 70, 0, 11)
    .mark('moon').glide(60, -6, 11).bend(-200, 55, 4, 11).glide(40, 0, 12).bend(200, 55, 2, 12)
    .mark('asteroids').glide(30, 0, 17).slalom(70, 34, 5, 17).glide(30, 0, 17).hill(50, 12).corkscrew(50, 6)
    .mark('mars').glide(50, 8, 12).bend(60, 60, 0, 11).glide(50, 0, 11).bend(-60, 60, 0, 11)
    .mark('saturn').glide(80, 6, 11).bend(90, 75, 0, 10).glide(70, 0, 10).bend(-180, 75, -4, 10).glide(70, 0, 10).bend(90, 75, 0, 10)
    .mark('comet').straight(60, -30).loop(12, 7).straight(20, -6).glide(40, 0, 20).turn(-360, 22, 18, 45).glide(50, 0, 13)
    .mark('wormhole').glide(50, 0, 24).glide(150, 0, 32).corkscrew(90, 5, 2).glide(60, 0, 30)
    .mark('return').glide(80, -8, 12).bend(60, 70, 0, 11).glide(60, -6, 11).bend(-60, 70, 0, 11).glide(90, -10, 10);
  return b.arrive();
}

export function dinos() {
  const b = lift(station(8).mark('gate').glide(40, 0, 8), 40, 14).mark('jungle')
    .glide(30, 0, 9).bend(60, 40, -4, 10).glide(30, -6, 10).bend(-60, 40, -2, 10)
    .mark('brachio').glide(70, -2, 9).bend(80, 55, 0, 9).glide(40, 0, 9).bend(-160, 55, 0, 9).glide(40, 0, 9).bend(80, 55, 0, 9)
    .mark('river').straight(30, -5).glide(50, 0, 16).slalom(55, 28, 3, 14).camel(60, 5, 2)
    .mark('trex').glide(50, 0, 7).bend(50, 40, 0, 7).glide(30, 0, 7).glide(30, 0, 24).bend(-100, 34, 2, 20, 45).bend(50, 34, 0, 20, 45);
  lift(b, 75, 44).mark('ptero')
    .glide(60, 0, 11).bend(-70, 55, 0, 11).glide(50, -4, 11).bend(70, 55, 0, 11).glide(40, 0, 10)
    .mark('drop').straight(68, -48).loop(10, 5).hill(32, 10).corkscrew(36, 4)
    .mark('volcano').glide(40, 4, 11).bend(150, 60, 6, 11).glide(40, 0, 11).bend(-150, 60, -2, 11).glide(30, -2, 12)
    .slalom(50, 30, 3, 12).glide(50, -8, 10);
  return b.arrive();
}

export function neige() {
  const b = station(10).mark('village').glide(70, 0, 8).bend(50, 45, 0, 9).bend(-50, 45, 0, 9);
  lift(b, 80, 44).mark('forest')
    .glide(30, 0, 12).straight(40, -20).slalom(65, 30, 4).camel(60, 6, 2)
    .mark('cave').glide(40, -6, 10).glide(90, 0, 10).bend(60, 45, 0, 10).glide(40, 0, 10).bend(-60, 45, 0, 10)
    .mark('lake').straight(30, -14).glide(70, 0, 13).bend(-100, 55, 0, 12).bend(100, 55, 0, 12);
  lift(b, 65, 38).mark('aurora')
    .glide(80, 0, 9).bend(80, 70, 0, 9).glide(40, 0, 9).bend(-80, 70, 0, 9)
    .mark('drop').straight(70, -50).loop(9.5, 5).straight(24).turn(360, 20, 11, 44).straight(30, 2).camel(70, 7, 3).glide(50, -4, 10);
  return b.arrive();
}

export function canyon() {
  const b = lift(station(10).mark('town').glide(60, 0, 8), 60, 28).mark('mesas')
    .glide(30, 0, 12).bend(60, 45, 0, 12).bend(-60, 45, 0, 12)
    .mark('train').straight(40, -22).glide(110, 0, 13).bend(30, 120, 0, 13).bend(-30, 120, 0, 13)
    .mark('mine').straight(30, -8).glide(30, 0, 16).slalom(70, 22, 4, 16).camel(50, 5, 2).glide(30, -4, 15).turn(360, 18, -8, 40).glide(30, 0, 15);
  lift(b, 90, 52).mark('arches')
    .glide(40, 0, 11).bend(-70, 50, 0, 11).glide(50, 0, 11).bend(70, 50, 0, 11).glide(30, 0, 9)
    .mark('drop').straight(72, -58).loop(11, 5).hill(36, 12).corkscrew(36, 4).camel(75, 8, 3).glide(40, 0, 12);
  return b.arrive();
}

export function ville() {
  const b = lift(station(30).mark('roofs').glide(30, 0, 9), 45, 24).mark('towers')
    .glide(30, 0, 12).bend(90, 30, -6, 12).glide(30, -4, 12).bend(-90, 30, -6, 12)
    .mark('bridge').straight(40, -22).glide(90, 0, 18)
    .mark('neons').loop(9, 5).slalom(60, 30, 3, 17).corkscrew(40, 3.5).turn(-360, 18, 12, 42);
  lift(b, 50, 22).mark('show').glide(90, 0, 10).bend(60, 55, 0, 10).bend(-60, 55, 0, 10).straight(45, -26).hill(30, 8).glide(40, -4, 11);
  return b.arrive();
}

export function foret() {
  const b = lift(station(5).mark('roots').glide(30, 0, 8), 35, 17).mark('village')
    .glide(30, 0, 10).bend(70, 30, 0, 10).bend(-70, 30, 0, 10)
    .mark('mushrooms').straight(30, -14).slalom(60, 24, 3, 14).camel(44, 4, 2)
    .mark('castle').glide(30, 2, 9).turn(300, 24, 8, 36).bend(-300, 36, 0, 12).glide(40, -10, 9);
  return b.arrive();
}
