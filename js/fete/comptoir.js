// Aux comptoirs des marchands, on compose sa commande en deux ou trois questions, puis on la mange sur
// place ou l'on part se promener avec.

// Trois questions au plus, quatre réponses au plus : on choisit vite, et chaque choix se voit.
const taille = { id: 'size', q: 'Quelle taille ?', choix: [['Petite', 0.92], ['Moyenne', 1.3], ['Grande', 1.8], ['Géante', 2.7]] };
// Une garniture : son nom, sa couleur et la manière de la poser.
const sur = (label, color, style) => [label, { color, style, name: label }];
// Une garniture au choix ; « rien » est le premier choix.
const garniture = (q, rien, ...choix) => ({ id: 'toppings', q, rien, choix });

export const CARTES = {
  crepes: {
    nom: 'La crêperie', un: 'La prendre et se promener', de: { size: 1.3 },
    etapes: [
      { id: 'toppings', q: 'Quelle crêpe ?', choix: [['Sucre et citron', [sur('Sucre et citron', '#fff6b8', 'poudre')[1]]], ['Chocolat', [sur('Chocolat', '#4a2410', 'filet')[1]]], ['Caramel', [sur('Caramel', '#d8891c', 'filet')[1]]], ['Fromage', [sur('Fromage fondu', '#ffc23a', 'filet')[1]]]] },
      { id: 'forme', q: 'Comment la plier ?', choix: [['En cornet', 'cornet'], ['En triangle', 'triangle'], ['En rouleau', 'rouleau'], ['À plat', 'plat']] },
      taille,
    ],
  },
  gaufre: {
    nom: 'Les gaufres', un: 'La prendre et se promener', de: { size: 1.3 },
    etapes: [
      { id: 'form', q: 'Quelle gaufre ?', choix: [['Carrée', 'carree'], ['Ronde', 'ronde'], ['En cœur', 'coeur'], ['En étoile', 'etoile']] },
      garniture('Et dessus ?', null, sur('Sucre glace', '#fffdf6', 'poudre'), sur('Chocolat', '#4a2410', 'filet'), sur('Chantilly', '#ffffff', 'nuage'), sur('Fraises', '#d81f3c', 'morceaux')),
      taille,
    ],
  },
  bretzel: {
    nom: 'Les bretzels', un: 'Le prendre et se promener', de: { size: 1.3 },
    etapes: [
      { id: 'form', q: 'Quel bretzel ?', choix: [['Nœud classique', 'noeud'], ['Bâton', 'baton'], ['Torsade', 'torsade'], ['En cœur', 'coeur']] },
      garniture('Et dessus ?', null, sur('Gros sel', '#ffffff', 'poudre'), sur('Fromage', '#ffc23a', 'filet'), sur('Chocolat', '#4a2410', 'filet'), sur('Cannelle et sucre', '#c97a3a', 'poudre')),
      taille,
    ],
  },
  popcorn: {
    nom: 'Le stand de pop-corn', un: 'Les prendre et se promener', de: { toppings: [] },
    etapes: [
      { id: 'gout', q: 'Quel pop-corn ?', choix: [['Sucré', 'sucre'], ['Salé', 'sale'], ['Caramel', 'caramel'], ['Arc-en-ciel', 'multi']] },
      { id: 'forme', q: 'Dans quoi ?', choix: [['Une boîte rayée', 'boite'], ['Un cornet', 'cornet'], ['Un seau', 'seau'], ['Un sac en papier', 'sac']] },
      { id: 'size', q: 'Quelle quantité ?', choix: [['Un petit creux', 0.65], ['Bien rempli', 1.35], ['Géant', 2.4]] },
    ],
  },
  fraises: {
    nom: 'Les fraises au chocolat', un: 'Les prendre et se promener', de: { size: 5 },
    etapes: [
      { id: 'chocolat', q: 'Quel chocolat ?', choix: [['Noir', '#3a1c10'], ['Au lait', '#8a5630'], ['Blanc', '#fff0d8'], ['Rose', '#ff9ab8']] },
      garniture('Quel décor ?', 'Nature', sur('Vermicelles', 'multi', 'poudre'), sur('Noisettes', '#c89a5a', 'poudre'), sur('Noix de coco', '#fffdf6', 'poudre')),
      { id: 'forme', q: 'Comment les présenter ?', choix: [['En brochettes', 'brochette'], ['En barquette', 'barquette'], ['En cornet', 'cornet'], ['En bouquet', 'bouquet']] },
    ],
  },
  pommes: {
    nom: 'Les pommes d’amour', un: 'La prendre et se promener', de: { size: 1.3 },
    etapes: [
      { id: 'color', q: 'Quel enrobage ?', choix: [['Sucre rouge', '#d81f3c'], ['Caramel', '#d8891c'], ['Chocolat', '#4a2410'], ['Sucre bleu', '#3f7fd8']] },
      garniture('Quel décor ?', 'Nature', sur('Vermicelles', 'multi', 'poudre'), sur('Noisettes', '#c89a5a', 'morceaux'), sur('Noix de coco', '#fffdf6', 'poudre')),
      taille,
    ],
  },
  barbe: {
    nom: 'La barbe à papa', un: 'La prendre et se promener',
    etapes: [
      { id: 'color', q: 'Quelle couleur ?', choix: [['Rose', '#ffb0d8'], ['Bleue', '#a8dcff'], ['Blanche', '#fffafa'], ['Arc-en-ciel', 'multi']] },
      { id: 'forme', q: 'Quelle forme ?', choix: [['Nuage', 'nuage'], ['En cœur', 'coeur'], ['En fleur', 'fleur'], ['Tête d’ourson', 'ourson']] },
      taille,
    ],
  },
  churros: {
    nom: 'Les churros', un: 'Les prendre et se promener',
    etapes: [
      { id: 'forme', q: 'Quelle forme ?', choix: [['Droits', 'droit'], ['En boucle', 'boucle'], ['En cœur', 'coeur'], ['En spirale', 'spirale']] },
      garniture('Et dessus ?', null, sur('Sucre', '#fff7e8', 'poudre'), sur('Chocolat', '#4a2410', 'filet'), sur('Caramel', '#d8891c', 'filet')),
      { id: 'size', q: 'Quelle quantité ?', choix: [['Quatre churros', 4], ['Huit churros', 8], ['Seize churros', 16]] },
    ],
  },
  limonade: {
    nom: 'La buvette', un: 'La prendre et se promener', de: { size: 1.3 },
    etapes: [
      { id: 'color', q: 'Quel parfum ?', choix: [['Au citron', '#ffe14d'], ['À la fraise', '#ff6a8a'], ['À la menthe', '#5fd8a8'], ['À la pêche', '#ffb46a']] },
      { id: 'forme', q: 'Dans quoi ?', choix: [['Un grand verre', 'verre'], ['Un bocal', 'bocal'], ['Une bouteille', 'bouteille'], ['Une noix de coco', 'coco']] },
      { id: 'ice', q: 'Des glaçons ?', choix: [['Sans glaçons', 0], ['Quelques glaçons', 3], ['Beaucoup de glaçons', 7]] },
    ],
  },
  glace: {
    nom: 'Le glacier', un: 'La prendre et se promener',
    etapes: [
      { id: 'forme', q: 'Dans quoi ?', choix: [['Cornet', 'cornet'], ['Petit pot', 'pot'], ['Coupe en verre', 'coupe'], ['Cornet géant', 'geant']] },
      { id: 'scoops', q: 'Quelles boules ?', choix: [['Vanille et fraise', ['#ffe9a8', '#ff8fb0']], ['Chocolat et vanille', ['#7a4a2a', '#ffe9a8']], ['Pistache et chocolat', ['#a8d878', '#7a4a2a']], ['Les trois ensemble', ['#ffe9a8', '#ff8fb0', '#a8d878']]] },
      garniture('Et dessus ?', 'Nature', sur('Chantilly', '#ffffff', 'nuage'), sur('Sauce chocolat', '#4a2410', 'filet'), sur('Vermicelles', 'multi', 'poudre')),
    ],
  },
  chocolat: {
    nom: 'Le chocolat chaud', un: 'Le prendre et se promener',
    etapes: [
      { id: 'color', q: 'Quel chocolat ?', choix: [['Au lait', '#8a5630'], ['Noir intense', '#4a2410'], ['Blanc vanille', '#f4e2c0'], ['Noisette', '#a8743a']] },
      garniture('Et dessus ?', 'Nature', sur('Guimauves', '#ffffff', 'cube'), sur('Chantilly', '#fffaf0', 'nuage'), sur('Cannelle', '#c97a3a', 'poudre')),
      { id: 'size', q: 'Quelle tasse ?', choix: [['Petite', 0.92], ['Moyenne', 1.3], ['Grande', 1.8]] },
    ],
  },
  marrons: {
    nom: 'Les marrons chauds', un: 'Les prendre et se promener', de: { toppings: [] },
    etapes: [
      { id: 'cuisson', q: 'Quelle recette ?', choix: [['Grillés au feu de bois', 'grille'], ['Au miel', 'miel'], ['À la vanille', 'vanille'], ['À la fleur de sel', 'sel']] },
      { id: 'forme', q: 'Dans quoi ?', choix: [['Un cornet', 'cornet'], ['Un bol', 'bol'], ['Un petit panier', 'panier']] },
      { id: 'size', q: 'Combien de marrons ?', choix: [['Quatre marrons', 4], ['Douze marrons', 12], ['Vingt-cinq marrons', 25]] },
    ],
  },
  boule: {
    nom: 'Les boules à neige', garder: true,
    etapes: [
      { id: 'scene', q: 'Quel décor sous la neige ?', choix: [['Le bonhomme de neige', 'bonhomme'], ['Le chalet', 'chalet'], ['La grande roue', 'roue'], ['Le château', 'chateau']] },
      { id: 'socle', q: 'Quel socle ?', choix: [['En bois', '#8a5a34'], ['Doré', '#ffc531'], ['Rouge', '#e2475f'], ['Bleu nuit', '#26407a']] },
      { id: 'size', q: 'Quelle taille ?', choix: [['Petite', 0.95], ['Grande', 1.45], ['Géante', 1.9]] },
    ],
    de: { flocons: 'blanc' },
  },
  ballons: {
    nom: 'Le marchand de ballons', question: 'Quelle couleur ?',
    couleurs: [['Rouge', '#e2475f'], ['Bleu', '#3f7fd8'], ['Jaune', '#ffb52e'], ['Rose', '#ff7ab8']],
    formes: [['Rond', 'rond'], ['En cœur', 'coeur'], ['En étoile', 'etoile'], ['Tête de chat', 'chat']],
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
  const order = { ...carte.de };
  const give = (options) => {
    guest.take(kind, { ...options, treat: true });
    done?.();
  };
  const serve = () => (carte.garder ? give({ ...order, keep: true }) : menu('Sur place ou à emporter ?', [
    { label: 'Manger tout de suite', sub: 'Devant le comptoir', run: () => give(order) },
    { label: carte.un, sub: 'Croix vers le bas pour croquer', run: () => give({ ...order, keep: true }) },
    { label: 'En prendre deux', sub: 'Une dans chaque main', run: () => give({ ...order, keep: true, count: 2 }) },
  ]));
  const step = (k) => {
    const s = carte.etapes[k];
    if (!s) return serve();
    const pick = (value) => () => { order[s.id] = value; step(k + 1); };
    const items = s.choix.map(([label, value]) => ({ label, run: pick(s.id === 'toppings' && !Array.isArray(value) ? [value] : value) }));
    if (s.rien) items.unshift({ label: s.rien, run: pick([]) });
    return menu(s.q, items);
  };
  return step(0);
}
