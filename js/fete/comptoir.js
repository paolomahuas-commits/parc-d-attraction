// Aux comptoirs des marchands, on compose sa commande question par question (sucré ou salé, forme,
// garnitures, taille, quantité, pour combien de personnes), puis on la mange sur place ou on part se
// promener avec. Les amis comptés dans la commande viennent la partager.
import { share } from './partage.js';

// Les cinq tailles, et ce qu'elles font à la pièce.
const TAILLES = [['Mini', 0.6], ['Petite', 0.92], ['Moyenne', 1.3], ['Grande', 1.8], ['Géante', 2.7]];
const GENS = [['Pour moi', 1], ['Pour deux', 2], ['Pour trois', 3], ['Pour quatre', 4], ['Pour la bande de six', 6]];
const gens = { id: 'gens', q: 'Pour combien de personnes ?', choix: GENS };
const taille = { id: 'size', q: 'Quelle taille ?', choix: TAILLES };
const combien = (pieces) => ({ id: 'number', q: 'Combien par personne ?', choix: pieces.map((label, i) => [label, i + 1]) });
// Une garniture : son nom, sa couleur et la manière de la poser.
const sur = (label, color, style) => [label, { color, style, name: label }];

const SUCRE = [sur('Sucre glace', '#fffdf6', 'poudre'), sur('Chocolat', '#4a2410', 'filet'), sur('Chantilly', '#ffffff', 'nuage'), sur('Fraises', '#d81f3c', 'morceaux'),
  sur('Caramel', '#d8891c', 'filet'), sur('Banane', '#ffe066', 'morceaux'), sur('Confiture', '#c22e4a', 'filet'), sur('Pistache', '#7fb83a', 'poudre')];
const SALE = [sur('Fromage fondu', '#ffc23a', 'filet'), sur('Jambon', '#ef8f8f', 'morceaux'), sur('Œuf', '#fff6c8', 'nuage'), sur('Champignons', '#c9a57a', 'morceaux'),
  sur('Tomates', '#e0392b', 'morceaux'), sur('Saumon', '#ff8a6a', 'morceaux'), sur('Herbes', '#3f8f3a', 'poudre')];

export const CARTES = {
  crepes: {
    nom: 'La crêperie', un: 'La prendre et se promener', classique: { sel: 'sucre', forme: 'cornet', toppings: [SUCRE[0][1]] },
    etapes: [
      { id: 'sel', q: 'Sucrée ou salée ?', choix: [['Sucrée', 'sucre'], ['Salée', 'sale'], ['Sucrée-salée', 'deux']] },
      { id: 'forme', q: 'Comment la plier ?', choix: [['En cornet', 'cornet'], ['En triangle', 'triangle'], ['En rouleau', 'rouleau'], ['En carré', 'carre'], ['À plat', 'plat']] },
      { id: 'toppings', q: 'Jusqu’à deux garnitures.', plusieurs: 2, choix: (o) => (o.sel === 'sale' ? SALE : o.sel === 'deux' ? [...SUCRE.slice(1, 4), ...SALE.slice(0, 4)] : SUCRE) },
      taille,
      combien(['Une crêpe', 'Deux crêpes', 'Trois crêpes', 'Quatre crêpes', 'Cinq crêpes']),
      gens,
    ],
  },
  gaufre: {
    nom: 'Les gaufres', un: 'La prendre et se promener', classique: { form: 'carree', toppings: [SUCRE[0][1]] },
    etapes: [
      { id: 'sel', q: 'Sucrée ou salée ?', choix: [['Sucrée', 'sucre'], ['Salée', 'sale'], ['Sucrée-salée', 'deux']] },
      { id: 'form', q: 'Quelle forme de gaufre ?', choix: [['Carrée', 'carree'], ['Ronde', 'ronde'], ['En cœur', 'coeur'], ['En étoile', 'etoile'], ['Longue', 'longue']] },
      taille,
      { id: 'toppings', q: 'Jusqu’à trois garnitures.', plusieurs: 3, choix: (o) => (o.sel === 'sale' ? SALE : o.sel === 'deux' ? [...SUCRE.slice(1, 4), ...SALE.slice(0, 4)] : SUCRE) },
      combien(['Une gaufre', 'Deux gaufres', 'Trois gaufres', 'Quatre gaufres', 'Cinq gaufres']),
      gens,
    ],
  },
  bretzel: {
    nom: 'Les bretzels', un: 'Le prendre et se promener', classique: { form: 'noeud', toppings: [sur('Gros sel', '#ffffff', 'poudre')[1]] },
    etapes: [
      { id: 'sel', q: 'Sucré ou salé ?', choix: [['Salé', 'sale'], ['Sucré', 'sucre'], ['Sucré-salé', 'deux']] },
      { id: 'form', q: 'Quelle forme de bretzel ?', choix: [['Nœud classique', 'noeud'], ['Bâton', 'baton'], ['Torsade', 'torsade'], ['Anneau', 'anneau'], ['En cœur', 'coeur']] },
      taille,
      { id: 'toppings', q: 'Jusqu’à trois garnitures.', plusieurs: 3, choix: (o) => {
        const salty = [sur('Gros sel', '#ffffff', 'poudre'), sur('Sésame', '#f0d9a0', 'poudre'), sur('Pavot', '#1c1830', 'poudre'), sur('Fromage', '#ffc23a', 'filet'), sur('Graines de courge', '#4f7a34', 'morceaux')];
        const sweet = [sur('Cannelle et sucre', '#c97a3a', 'poudre'), sur('Chocolat', '#4a2410', 'filet'), sur('Caramel', '#d8891c', 'filet'), sur('Sucre glace', '#fffdf6', 'poudre'), sur('Noisettes', '#a8743a', 'morceaux')];
        return o.sel === 'sale' ? salty : o.sel === 'sucre' ? sweet : [...salty.slice(0, 3), ...sweet.slice(0, 3)];
      } },
      combien(['Un bretzel', 'Deux bretzels', 'Trois bretzels', 'Quatre bretzels', 'Cinq bretzels']),
      gens,
    ],
  },
  popcorn: {
    nom: 'Le stand de pop-corn', un: 'Les prendre et se promener', classique: { gout: 'sucre', forme: 'boite', toppings: [] },
    etapes: [
      { id: 'gout', q: 'Sucré ou salé ?', choix: [['Sucré', 'sucre'], ['Salé', 'sale'], ['Caramel', 'caramel'], ['Au beurre', 'beurre'], ['Au chocolat', 'chocolat'], ['Arc-en-ciel', 'multi']] },
      { id: 'forme', q: 'Dans quoi ?', choix: [['Un cornet', 'cornet'], ['Un gobelet', 'gobelet'], ['Une boîte rayée', 'boite'], ['Un seau', 'seau'], ['Un sac en papier', 'sac']] },
      { id: 'size', q: 'Quelle quantité ?', choix: [['Un petit creux', 0.65], ['Une portion', 1], ['Bien rempli', 1.35], ['Très grand', 1.8], ['Géant', 2.4]] },
      gens,
    ],
  },
  fraises: {
    nom: 'Les fraises au chocolat', un: 'Les prendre et se promener', classique: { chocolat: '#4a2410', forme: 'brochette', size: 5, toppings: [] },
    etapes: [
      { id: 'chocolat', q: 'Quel chocolat ?', choix: [['Noir', '#3a1c10'], ['Au lait', '#8a5630'], ['Blanc', '#fff0d8'], ['Rose', '#ff9ab8'], ['Caramel', '#d8912c']] },
      { id: 'toppings', q: 'Jusqu’à deux décors.', plusieurs: 2, choix: () => [sur('Vermicelles', 'multi', 'poudre'), sur('Noisettes', '#c89a5a', 'poudre'), sur('Noix de coco', '#fffdf6', 'poudre'), sur('Perles dorées', '#ffd23a', 'morceaux'), sur('Filet blanc', '#fff6e8', 'filet')] },
      { id: 'forme', q: 'Comment les présenter ?', choix: [['En brochettes', 'brochette'], ['En barquette', 'barquette'], ['En cornet', 'cornet'], ['En bouquet', 'bouquet'], ['En coupe', 'coupe']] },
      { id: 'size', q: 'Quelle quantité ?', choix: [['Trois fraises', 3], ['Cinq fraises', 5], ['Huit fraises', 8], ['Dix fraises', 10], ['Quinze fraises', 15]] },
    ],
  },
  pommes: {
    nom: 'Les pommes d’amour', un: 'La prendre et se promener', classique: { color: '#d81f3c', toppings: [], size: 1.05 },
    etapes: [
      { id: 'color', q: 'Quel enrobage ?', choix: [['Sucre rouge', '#d81f3c'], ['Caramel', '#d8891c'], ['Chocolat', '#4a2410'], ['Chocolat blanc', '#fff0d8'], ['Sucre bleu', '#3f7fd8'], ['Sucre vert', '#3fbf6a']] },
      { id: 'toppings', q: 'Quel décor ?', plusieurs: 1, choix: () => [sur('Vermicelles', 'multi', 'poudre'), sur('Noisettes', '#c89a5a', 'morceaux'), sur('Noix de coco', '#fffdf6', 'poudre'), sur('Perles dorées', '#ffd23a', 'morceaux'), sur('Mini guimauves', '#ffc8dc', 'cube')] },
      taille,
      { id: 'number', q: 'Combien de pommes ?', choix: [['Une pomme', 1], ['Deux pommes', 2], ['Trois pommes', 3]] },
    ],
  },
  barbe: {
    nom: 'La barbe à papa', un: 'La prendre et se promener', classique: { color: '#ffb0d8', forme: 'nuage', size: 1.05 },
    etapes: [
      { id: 'color', q: 'Quelle couleur ?', choix: [['Rose', '#ffb0d8'], ['Bleue', '#a8dcff'], ['Blanche', '#fffafa'], ['Violette', '#cfa8ff'], ['Jaune', '#ffe48a'], ['Arc-en-ciel', 'multi']] },
      { id: 'forme', q: 'Quelle forme ?', choix: [['Nuage', 'nuage'], ['En cœur', 'coeur'], ['En fleur', 'fleur'], ['En tour', 'tour'], ['Tête d’ourson', 'ourson']] },
      taille,
      gens,
    ],
  },
  churros: {
    nom: 'Les churros', un: 'Les prendre et se promener', classique: { forme: 'droit', size: 6, toppings: [sur('Sucre', '#fff7e8', 'poudre')[1]] },
    etapes: [
      { id: 'forme', q: 'Quelle forme ?', choix: [['Droits', 'droit'], ['En boucle', 'boucle'], ['En cœur', 'coeur'], ['En spirale', 'spirale'], ['Mini churros', 'mini']] },
      { id: 'toppings', q: 'Jusqu’à deux nappages.', plusieurs: 2, choix: () => [sur('Sucre', '#fff7e8', 'poudre'), sur('Chocolat', '#4a2410', 'filet'), sur('Caramel', '#d8891c', 'filet'), sur('Pâte à la noisette', '#6a3a1c', 'filet'), sur('Confiture de fraise', '#c22e4a', 'filet'), sur('Chantilly', '#ffffff', 'nuage')] },
      { id: 'size', q: 'Quelle quantité ?', choix: [['Quatre churros', 4], ['Six churros', 6], ['Huit churros', 8], ['Douze churros', 12], ['Seize churros', 16]] },
      gens,
    ],
  },
  limonade: {
    nom: 'La buvette', un: 'La prendre et se promener', classique: { color: '#ffe14d', ice: 3, forme: 'verre', size: 1.05 },
    etapes: [
      { id: 'color', q: 'Quel parfum ?', choix: [['Au citron', '#ffe14d'], ['À la fraise', '#ff6a8a'], ['À la menthe', '#5fd8a8'], ['À la pêche', '#ffb46a'], ['À la framboise', '#d83a6a'], ['À la mangue', '#ffa01c']] },
      { id: 'sucre', q: 'Sucrée comment ?', choix: [['Bien sucrée', 2], ['Peu sucrée', 1], ['Sans sucre', 0]] },
      { id: 'ice', q: 'Des glaçons ?', choix: [['Sans glaçons', 0], ['Quelques glaçons', 3], ['Beaucoup de glaçons', 7]] },
      { id: 'forme', q: 'Dans quoi ?', choix: [['Un verre', 'verre'], ['Un gobelet à couvercle', 'gobelet'], ['Un bocal', 'bocal'], ['Une bouteille', 'bouteille'], ['Une noix de coco', 'coco']] },
      { id: 'size', q: 'Quelle taille ?', choix: TAILLES },
      gens,
    ],
  },
  glace: {
    nom: 'Le glacier', un: 'La prendre et se promener', classique: { forme: 'cornet', scoops: ['#ffe9a8', '#ff8fb0'], toppings: [] },
    etapes: [
      { id: 'forme', q: 'Cornet, pot ou coupe ?', choix: [['Cornet', 'cornet'], ['Cornet au chocolat', 'choco'], ['Petit pot', 'pot'], ['Coupe en verre', 'coupe'], ['Cornet géant', 'geant']] },
      { id: 'scoops', q: 'Composez jusqu’à trois boules.', plusieurs: 3, repete: true, choix: () => [['Vanille', '#ffe9a8'], ['Fraise', '#ff8fb0'], ['Pistache', '#a8d878'], ['Chocolat', '#7a4a2a'], ['Myrtille', '#7a6ad0'], ['Citron', '#fff26a'], ['Caramel', '#e0a04a'], ['Framboise', '#d8487a'], ['Menthe-chocolat', '#8fe0c0'], ['Noix de coco', '#fffaf0']] },
      { id: 'toppings', q: 'Jusqu’à deux nappages.', plusieurs: 2, choix: () => [sur('Chantilly', '#ffffff', 'nuage'), sur('Sauce chocolat', '#4a2410', 'filet'), sur('Vermicelles', 'multi', 'poudre'), sur('Caramel', '#d8891c', 'filet'), sur('Éclats de noisette', '#c89a5a', 'morceaux')] },
      combien(['Une glace', 'Deux glaces', 'Trois glaces']),
      gens,
    ],
  },
  chocolat: {
    nom: 'Le chocolat chaud', un: 'Le prendre et se promener', classique: { color: '#7a4a2a', toppings: [], size: 1.05 },
    etapes: [
      { id: 'color', q: 'Quel chocolat ?', choix: [['Au lait', '#8a5630'], ['Noir', '#4a2410'], ['Blanc', '#f4e2c0'], ['À la noisette', '#a8743a'], ['À la fraise', '#d8788a']] },
      { id: 'toppings', q: 'Jusqu’à deux suppléments.', plusieurs: 2, choix: () => [sur('Guimauves', '#ffffff', 'cube'), sur('Chantilly', '#fffaf0', 'nuage'), sur('Cannelle', '#c97a3a', 'poudre'), sur('Copeaux', '#3a1c10', 'morceaux'), sur('Caramel', '#d8891c', 'filet')] },
      taille,
      gens,
    ],
  },
  marrons: {
    nom: 'Les marrons chauds', un: 'Les prendre et se promener', classique: { cuisson: 'grille', forme: 'cornet', size: 8, toppings: [] },
    etapes: [
      { id: 'cuisson', q: 'Quelle recette ?', choix: [['Grillés au feu de bois', 'grille'], ['Au miel', 'miel'], ['À la vanille', 'vanille'], ['À la cannelle', 'cannelle'], ['À la fleur de sel', 'sel']] },
      { id: 'forme', q: 'Dans quoi ?', choix: [['Un cornet', 'cornet'], ['Un sachet', 'sac'], ['Une barquette', 'barquette'], ['Un bol', 'bol'], ['Un petit panier', 'panier']] },
      { id: 'size', q: 'Combien de marrons ?', choix: [['Quatre marrons', 4], ['Huit marrons', 8], ['Douze marrons', 12], ['Dix-huit marrons', 18], ['Vingt-cinq marrons', 25]] },
      { id: 'toppings', q: 'Jusqu’à deux suppléments.', plusieurs: 2, choix: () => [sur('Sucre glace', '#fffdf6', 'poudre'), sur('Chocolat fondu', '#3a1c10', 'filet'), sur('Caramel', '#d8891c', 'filet'), sur('Chantilly', '#ffffff', 'nuage'), sur('Éclats de noisette', '#d8a860', 'morceaux')] },
      gens,
    ],
  },
  boule: {
    nom: 'Les boules à neige', garder: true, classique: { scene: 'bonhomme', socle: '#8a5a34', flocons: 'blanc', size: 1.15 },
    etapes: [
      { id: 'scene', q: 'Quel décor sous la neige ?', choix: [['Le grand sapin', 'sapin'], ['Le bonhomme de neige', 'bonhomme'], ['Le chalet', 'chalet'], ['La grande roue', 'roue'], ['Le carrousel', 'carrousel'], ['Le château', 'chateau'], ['Le renne', 'renne']] },
      { id: 'socle', q: 'Quel socle ?', choix: [['En bois', '#8a5a34'], ['Doré', '#ffc531'], ['Rouge', '#e2475f'], ['Bleu nuit', '#26407a'], ['Blanc', '#f4f0ea'], ['Rose', '#ff7ab8']] },
      { id: 'flocons', q: 'Quels flocons ?', choix: [['Blancs', 'blanc'], ['Dorés', 'or'], ['Argentés', 'argent'], ['Roses', 'rose'], ['De toutes les couleurs', 'multi']] },
      { id: 'size', q: 'Quelle taille ?', choix: [['Toute petite', 0.75], ['Petite', 0.95], ['Moyenne', 1.15], ['Grande', 1.45], ['Géante', 1.9]] },
    ],
  },
  ballons: {
    nom: 'Le marchand de ballons', question: 'Quelle couleur ?',
    couleurs: [['Rouge', '#e2475f'], ['Bleu', '#3f7fd8'], ['Jaune', '#ffb52e'], ['Vert', '#3fbf6a'], ['Violet', '#8b4fc4'], ['Rose', '#ff7ab8']],
    formes: [['Rond', 'rond'], ['En cœur', 'coeur'], ['En étoile', 'etoile'], ['Tête de chat', 'chat'], ['Tête de lapin', 'lapin']],
  },
};

// « done » : ce qui suit la commande (le carnet des spécialités du marché, par exemple).
export function compose(park, guest, kind, done) {
  const carte = CARTES[kind];
  const menu = (text, items) => park.fete.open('menu', guest, { title: carte.nom, text, items });
  if (kind === 'ballons') {
    return menu(carte.question, carte.couleurs.map(([name, color]) => ({
      label: name, run: () => menu('Quelle forme ?', carte.formes.map(([label, shape]) => ({ label, run: () => { guest.take(kind, { color, shape, keep: true }); done?.(); } }))),
    })));
  }
  const order = {};
  // La commande passée : on la tient, et les amis viennent partager.
  const give = (options) => {
    const { gens: people = 1, ...rest } = options;
    const treat = { ...rest, treat: true };
    guest.take(kind, treat);
    share(park, guest, kind, treat, people - 1);
    done?.();
  };
  const serve = () => (carte.garder ? (guest.take(kind, { ...order, treat: true, keep: true }), done?.()) : ask());
  const ask = () => menu('Sur place ou à emporter ?', [
    { label: 'Manger tout de suite', sub: 'Devant le comptoir', run: () => give(order) },
    { label: (order.number ?? 1) > 1 ? 'Les prendre et se promener' : carte.un, sub: 'Croix vers le bas pour croquer', run: () => give({ ...order, keep: true }) },
    ...((order.number ?? 1) === 1 ? [{ label: 'En prendre deux', sub: 'Une dans chaque main', run: () => give({ ...order, keep: true, count: 2 }) }] : []),
  ]);
  const step = (k) => {
    const s = carte.etapes[k];
    if (!s) return serve();
    const choix = typeof s.choix === 'function' ? s.choix(order) : s.choix;
    if (!s.plusieurs) {
      const items = choix.map(([label, value]) => ({ label, run: () => { order[s.id] = value; step(k + 1); } }));
      // La commande toute faite, pour les pressés.
      if (k === 0) items.push({ label: 'La recette de la maison', sub: 'Sans autre question', run: () => { Object.assign(order, carte.classique); serve(); } });
      return menu(s.q, items);
    }
    const chosen = [];
    const next = () => {
      const finish = () => {
        order[s.id] = chosen.map(([, value]) => value);
        step(k + 1);
      };
      if (chosen.length === s.plusieurs) return finish();
      const items = choix.filter((c) => s.repete || !chosen.some(([label]) => label === c[0]))
        .map((c) => ({ label: c[0], sub: chosen.length ? 'Ajouter' : 'Premier choix', run: () => { chosen.push(c); next(); } }));
      if (chosen.length) items.unshift({ label: 'C’est prêt', sub: chosen.map((c) => c[0]).join(', '), run: finish });
      // Une glace a toujours au moins une boule ; le reste peut se prendre nature.
      else if (s.id !== 'scoops') items.unshift({ label: 'Nature', sub: 'Sans garniture', run: finish });
      return menu(s.q, items);
    };
    return next();
  };
  return step(0);
}
