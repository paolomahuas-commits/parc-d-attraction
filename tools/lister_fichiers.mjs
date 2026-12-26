// 292. La liste des fichiers du jeu, mise de côté à la première visite pour jouer sans connexion.
// À relancer quand un fichier est ajouté ou retiré :  node tools/lister_fichiers.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const walk = (dir) => fs.readdirSync(root + dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const list = ['./', 'index.html', 'manifest.webmanifest', ...walk('css'), ...walk('js'), ...walk('icons')].sort();
fs.writeFileSync(`${root}fichiers.json`, `${JSON.stringify(list, null, 0)}\n`);
console.log(`${list.length} fichiers`);
