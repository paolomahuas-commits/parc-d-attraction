// 50. Les réglages préférés : jusqu'à cinq combinaisons par lieu ou par manège, reprises d'un seul bouton
// dans le panneau « Personnaliser » et dans la préparation d'un défi (Y : garder, X : reprendre).
import { sound } from './audio.js';
import { t as tr } from './fete/langue.js';

const CLE = 'parc.favoris', MAX = 5;
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) ?? {}; } catch { return {}; } };
let tous = lire();
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(tous)); } catch { /* mémoire pleine */ } };
export const favoris = (id) => tous[id] ?? [];
const photo = (items) => Object.fromEntries(items.map((it) => [it.title, it.at()]));
const pareil = (items, f) => items.every((it) => f[it.title] === undefined || f[it.title] === it.at());

export function ajouter(id, items) {
  const l = (tous[id] ??= []), at = l.findIndex((f) => pareil(items, f));
  if (at >= 0) return at;
  if (l.length >= MAX) l.shift();
  l.push(photo(items)); garder(); return l.length - 1;
}
export function oublier(id, i) { tous[id]?.splice(i, 1); if (!tous[id]?.length) delete tous[id]; garder(); }
export function reprendre(items, f) {
  // Un réglage peut en cacher un autre : on passe deux fois, le temps que tout se pose.
  for (let k = 0; k < 2; k++) for (const it of items) { const but = f[it.title], n = it.names.length; if (but !== undefined && but < n && but !== it.at()) it.step(but - it.at()); }
}
export const choisi = (id, items) => favoris(id).findIndex((f) => pareil(items, f));
// Le suivant de la liste, pour la manette.
export function suivant(id, items) { const l = favoris(id); if (!l.length) return -1; const i = (choisi(id, items) + 1) % l.length; reprendre(items, l[i]); return i; }

// La rangée d'étoiles, sous les réglages.
export function rangee(id, items, refaire) {
  const row = document.createElement('div'), l = favoris(id), ici = choisi(id, items); row.className = 'favoris';
  const bouton = (text, run, cls = '', dit = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; if (dit) b.setAttribute('aria-label', tr(dit)); b.addEventListener('click', (e) => { e.stopPropagation(); run(); refaire(); }); row.append(b); return b; };
  const s = document.createElement('small'); s.textContent = l.length ? 'Mes préférés (X)' : 'Mes préférés'; row.append(s);
  l.forEach((f, i) => bouton(`★ ${i + 1}`, () => { reprendre(items, f); sound.star(); }, i === ici ? 'ici' : '', `Reprendre la combinaison ${i + 1}`));
  if (ici < 0) bouton(l.length ? '+ Garder (Y)' : '+ Garder cette combinaison (Y)', () => { ajouter(id, items); sound.star(); }, 'plus');
  else bouton('Oublier', () => { oublier(id, ici); sound.click(0); }, 'plus');
  return row;
}
