// 267. La mascotte, les forains et les agents parlent avec la voix de synthèse de l'appareil, en français.
import { comfort } from './confort.js';
import { sound } from './audio.js';

// « force » interrompt ce qui est en cours ; sinon on attend son tour.
export function parler(text, { pitch = 1, rate = 1.02, force = false } = {}) {
  const synth = window.speechSynthesis;
  if (!synth || !comfort.voices || sound.muted || !comfort.fx) return false;
  if (synth.speaking && !force) return false;
  if (force) synth.cancel();
  const u = new SpeechSynthesisUtterance(String(text).replace(/[«»]/g, ''));
  u.lang = 'fr-FR';
  u.voice = synth.getVoices().find((v) => v.lang?.toLowerCase().startsWith('fr')) ?? null;
  u.pitch = pitch;
  u.rate = rate;
  u.volume = Math.min(1, comfort.fx);
  synth.speak(u);
  return true;
}
