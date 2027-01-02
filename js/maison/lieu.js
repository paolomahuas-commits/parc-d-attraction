// « Chez vous » : un vallon à soi, avec sa maison, son jardin, et ce que partagent ses activités.
import { noise3 } from '../core.js';

export const M = { x: 3000, z: -3000 };
export const MAISON = { x: 0, z: 14, w: 16, d: 10, h: 3.6 }; // la façade regarde le portail, au sud
export const CHAMP = { x: 46, z: 4, w: 30, d: 40 }; // le terrain des parcours à créer
export { survol, attraction, partie, cran, jauge, clamp, lerp, smooth, wipe, mount, cue, repose } from '../baie/lieu.js';
import { clamp, lerp, smooth } from '../baie/lieu.js';

export const CHEZ_VOUS = [
  ['La maison', 'Aménager la maison'], ['Mon animal', 'Retrouver mon animal'], ['Le dressing', 'Ouvrir le dressing'], ['Le studio de danse', 'Inventer une danse'],
  ['Le journal de bord', 'Ouvrir mon journal'], ['Le parcours à créer', 'Créer un parcours'],
];
// Le vallon : plat où l'on marche, des collines tout autour, un étang à l'ouest.
export function sol(x, z) {
  const d = Math.hypot(x * 0.72 - 9, z), far = smooth(d, 40, 110);
  let y = far * (5 + noise3(x * 0.018, 5, z * 0.018) * 30);
  const e = Math.hypot((x + 33) / 1.35, z - 19);
  if (e < 9.5) y = lerp(-1.1, y, smooth(e, 5.5, 9.5));
  return y;
}
export const floorAt = (x, z) => Math.max(-0.35, sol(x - M.x, z - M.z));
export function keepInside(p) {
  const x = clamp(p.x - M.x, -42, 64), z = clamp(p.z - M.z, -31, 33);
  p.x = M.x + x; p.z = M.z + z;
}
export const dedans = (w) => Math.abs(w.pos.x - M.x - MAISON.x) < MAISON.w / 2 && Math.abs(w.pos.z - M.z - MAISON.z) < MAISON.d / 2;

// Ce que l'on a choisi se garde d'une visite à l'autre.
const cle = (nom) => `parc.chez-vous.${nom}`;
export function garde(nom, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(cle(nom)));
    localStorage.setItem(cle(nom), JSON.stringify(value));
  } catch { /* stockage refusé */ }
  return value ?? null;
}
// Reprend les réglages gardés ; les indices d'une ancienne liste trop longue reviennent au premier choix.
export function reprendre(nom, set) {
  const saved = garde(nom);
  for (const [k, v] of Object.entries(saved ?? {})) if (set.lists[k] && Number.isInteger(v)) set.chosen[k] = v % set.lists[k].length;
  return () => garde(nom, set.chosen);
}
// Quatre réponses autour de la croix : « choix » est une liste de textes.
export const ORDRE = ['left', 'up', 'right', 'down'];
const FLECHES = { left: '←', up: '↑', right: '→', down: '↓' };
export function question(run, texte, choix) {
  run.stage.querySelector('.reponses')?.remove();
  if (!choix) return;
  const box = document.createElement('div');
  box.className = 'reponses';
  box.innerHTML = `<p></p>${choix.map((c, i) => `<b class="${ORDRE[i]}">${FLECHES[ORDRE[i]]} <span></span></b>`).join('')}`;
  box.querySelector('p').textContent = texte;
  box.querySelectorAll('span').forEach((n, i) => { n.textContent = choix[i]; });
  run.stage.append(box);
}
