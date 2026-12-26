// Outils partagés par les nouveautés : sièges, voix, petites annonces.
import { THREE } from '../core.js';
import { sound } from '../audio.js';
import { comfort } from '../confort.js';
import { dire } from '../voix.js';
import { paint, box, cyl, put, group, bake, board } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';

export const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 });
export const white = () => paint('#fff7ef', { rough: 0.45 });
export const dark = () => paint('#33294a', { rough: 0.6 });
export const chrome = () => paint('#d5dae4', { rough: 0.2, metal: 0.85 });
export const wood = () => paint('#9a6a3c', { rough: 0.9 });
export const stone = () => paint('#9c94ae', { rough: 0.95 });
export const COLORS = ['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf6a', '#8b4fc4', '#ff7ab8'];
export const ease = (from, to, dt, rate) => from + (to - from) * Math.min(1, dt * rate);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const clamp = THREE.MathUtils.clamp;

// Un voisin de banquette, qui sait lever les bras et s'agripper.
export const neighbours = [];
export function neighbour(parent, x, seatY, z, ry = 0) {
  const v = new Visitor(parent, { scale: 1 });
  v.group.position.set(x, seatY - 0.76, z);
  v.group.rotation.y = ry;
  v.legs.forEach((leg) => (leg.rotation.x = -1.45));
  v.arms.forEach((arm, i) => arm.rotation.set(-1.1, 0, (i ? 1 : -1) * 0.12));
  neighbours.push(v); // ils réagiront pendant le tour
  return v;
}

// Une place à prendre : le groupe où le promeneur viendra s'asseoir.
export function seatAt(parent, x = 0, y = 0, z = 0, ry = 0) {
  return group(parent, x, y, z, ry);
}

// La seconde place d'un manège, avec le voisin qui la cède.
export function secondSeat(parent, x, y, z, neighbourGroup, ry = 0) {
  const seat = new THREE.Group();
  seat.position.set(x, y, z);
  seat.rotation.y = ry;
  return {
    seat,
    board() { if (neighbourGroup) neighbourGroup.visible = false; parent.add(seat); },
    leave() { seat.removeFromParent(); if (neighbourGroup) neighbourGroup.visible = true; },
    rehide() { if (neighbourGroup) neighbourGroup.visible = false; },
  };
}

// L'enseigne d'un manège : deux mâts et un panneau lisible des deux côtés.
export function banner(root, still, x, z, name, color, facing = 0, width = 6) {
  const c = Math.cos(facing), s = Math.sin(facing);
  for (const side of [-1, 1]) {
    put(still, cyl(0.12, 0.15, 3.6, 10), dark(), [x + c * side * (width / 2), 1.8, z - s * side * (width / 2)]);
    put(still, cyl(0.2, 0.2, 0.24, 10), gold(), [x + c * side * (width / 2), 3.7, z - s * side * (width / 2)]);
  }
  for (const turn of [0, Math.PI]) {
    const plate = board(name, color, width, width * 0.24);
    plate.position.set(x, 3.9, z);
    plate.rotation.y = facing + turn;
    plate.translateZ(0.06);
    root.add(plate);
  }
  put(still, box(width + 0.6, 0.16, 0.16), gold(), [x, 3.06, z], [0, facing, 0]);
}

// ---------- La voix du forain ----------
let voice = null;
export function announce(text) {
  if (sound.muted || !comfort.voice || !window.speechSynthesis) return false;
  try {
    voice ??= window.speechSynthesis.getVoices().find((v) => v.lang?.startsWith('fr') && v.localService) ?? null;
    // Sans voix installée sur l'appareil, on se contente du jingle et du texte.
    if (!voice) return false;
    window.speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = voice.lang;
    line.rate = 1.08;
    line.pitch = 1.15;
    dire(line);
    return true;
  } catch {
    return false;
  }
}
export const jingle = () => {
  [0, 4, 7, 12].forEach((note, i) => sound.note(note, 0.1, i * 0.09));
};

export { paint, box, cyl, put, group, bake, board };
