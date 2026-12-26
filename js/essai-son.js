// L'essai d'un curseur de volume : tant qu'on le déplace, un exemple se répète à la force choisie.
import { sound } from './audio.js';
import { music } from './music.js';
import { parler } from './voix.js';
import { moveSound } from './moves.js';

export const PHRASE = 'La montgolfière d’or passe au-dessus du parc.';
let kind = null, moved = 0, timer = 0, turn = 0, series = 0;

const SAMPLES = {
  // La phrase se termine toujours ; la suivante prend la force du moment.
  voice: () => {
    // Si l'on est passé à un autre curseur entre-temps, cette phrase ne relance rien.
    const mine = series;
    return parler(PHRASE, { force: true, then: () => mine === series && (timer = setTimeout(next, 250)) }) ? 0 : 1500;
  },
  actions: () => {
    if (turn++ % 2) sound.whistle();
    else moveSound('horn');
    return 1100;
  },
  fx: () => { sound.pop(); setTimeout(() => sound.boing(), 260); return 850; },
  music: () => { music.sample('music'); return 900; },
  crowd: () => { music.sample('crowd'); return 1100; },
};

function next() {
  timer = 0;
  // On s'arrête une seconde et demie après le dernier mouvement.
  if (!kind || performance.now() - moved > 1500) {
    kind = null;
    return;
  }
  const wait = SAMPLES[kind]();
  if (wait) timer = setTimeout(next, wait);
  else timer = -1; // la voix préviendra quand elle aura fini
}

export function essayer(id) {
  const changed = kind !== id;
  if (changed) series++;
  kind = id;
  moved = performance.now();
  if (changed && id !== 'voice') window.speechSynthesis?.cancel();
  if (changed || !timer) {
    clearTimeout(timer);
    next();
  }
}
