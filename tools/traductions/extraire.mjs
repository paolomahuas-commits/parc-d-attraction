// Les chaînes ajoutées depuis la dernière sauvegarde, absentes du dictionnaire.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// Le dépôt doit avoir tout son historique : git fetch --unshallow origin main
const root = fileURLToPath(new URL('../../', import.meta.url)).replace(/\/$/, '');
const { DICTIONNAIRE, MODELES } = await import(root + '/js/fete/langues-data.js');
const added = execSync(`git -C ${root} diff -U0 97285c6 -- js index.html ':!js/fete/langues-data.js' ':!js/*-data.js'; cd ${root} && git ls-files -o --exclude-standard js | grep -v -- '-data' | xargs -r sed 's/^/+/'`, { encoding: 'utf8', maxBuffer: 1 << 26 })
  .split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1));
const found = new Set();
const keep = (s) => {
  s = s.replaceAll('\u00a0', ' ').replaceAll('\\u00a0', ' ').trim();
  if (!s) return;
  if (!/[A-ZÀÂÉÈÊÎÔÇŒ]/.test(s[0]) && !/^[‹›✓·]/.test(s) && !(/ |’/.test(s) && /^\p{Ll}[\p{L}’ ,.…!?()-]+$/u.test(s) && /[’éèàêîôûç…]| (le|la|les|un|une|des|de|du|à|avec|votre|vous|il|elle|en) /.test(` ${s} `))) return;
  if (!/\p{Ll}{2}/u.test(s)) return;
  if (/^(Key|Arrow|Digit|Numpad|Shift|Control|Page|Bracket)[A-Z0-9]?\w*$/.test(s)) return;
  if (DICTIONNAIRE[s] || MODELES.some(([p]) => p.test(s))) return;
  found.add(s);
};
for (const line of added) {
  if (/^\s*\/\//.test(line) || line.length > 3000) continue;
  for (const m of line.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) keep((m[1] ?? m[2] ?? m[3]).replace(/\\'/g, "'"));
  // Les chaînes glissées à l'intérieur d'un gabarit.
  for (const m of line.matchAll(/'((?:[^'\\]|\\.)*)'/g)) keep(m[1].replace(/\\'/g, "'"));
  for (const m of line.matchAll(/>([^<>{}$]+)</g)) keep(m[1]);
  for (const m of line.matchAll(/(?:aria-label|title|placeholder)="([^"]+)"/g)) keep(m[1]);
}
console.log(found.size);
console.log([...found].join('\n'));
