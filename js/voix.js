// 267. La mascotte, les forains et les agents parlent avec la voix de synthèse de l'appareil, en français.
import { comfort } from './confort.js';
import { sound } from './audio.js';

let token = 0, timer = 0;

// Toute phrase passe par ici : à la force choisie, et le reste baisse le temps qu'elle est dite.
export function dire(u, then) {
  const synth = window.speechSynthesis, mine = ++token;
  u.volume = Math.min(1, comfort.voice);
  const done = () => {
    if (mine !== token) return;
    token++;
    clearTimeout(timer);
    sound.duck(false);
    then?.();
  };
  u.onend = u.onerror = done;
  clearTimeout(timer);
  // Certains appareils n'annoncent pas la fin : on la devine à la longueur du texte.
  timer = setTimeout(done, 1500 + u.text.length * 90);
  sound.duck(true);
  synth.speak(u);
}

// « force » interrompt ce qui est en cours ; sinon on attend son tour.
export function parler(text, { pitch = 1, rate = 1.02, force = false, then = null } = {}) {
  const synth = window.speechSynthesis;
  if (!synth || !comfort.voice || sound.muted) return false;
  if (synth.speaking && !force) return false;
  if (force) synth.cancel();
  const u = new SpeechSynthesisUtterance(String(text).replace(/[«»]/g, ''));
  u.lang = 'fr-FR';
  u.voice = synth.getVoices().find((v) => v.lang?.toLowerCase().startsWith('fr')) ?? null;
  u.pitch = pitch;
  u.rate = rate;
  dire(u, then);
  return true;
}
