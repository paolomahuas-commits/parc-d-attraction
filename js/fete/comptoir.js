// Aux comptoirs des marchands, on compose sa commande : garniture, boules, couleur et forme du
// ballon, puis on la mange sur place ou on part se promener avec, à une ou deux à la fois.
export const CARTES = {
  crepes: {
    nom: 'La crêperie', question: 'Quelle crêpe vous fait envie ?', un: 'La prendre et se promener', deux: 'En prendre deux',
    choix: [['Au sucre', '#fff7e8'], ['Au Nutella', '#4a2410'], ['À la confiture', '#c22e4a'], ['À la chantilly', '#ffffff']],
  },
  // Gaufres et bretzels : la forme, la taille, jusqu'à trois garnitures, puis combien l'on en veut.
  gaufre: {
    nom: 'Les gaufres', question: 'Quelle forme de gaufre ?', un: 'La prendre et se promener',
    formes: [['Carrée', 'carree'], ['Ronde', 'ronde'], ['En cœur', 'coeur'], ['En étoile', 'etoile'], ['Longue', 'longue']],
    garnitures: [['Sucre glace', '#fffdf6', 'poudre'], ['Chocolat', '#4a2410', 'filet'], ['Chantilly', '#ffffff', 'nuage'], ['Fraises', '#d81f3c', 'morceaux'],
      ['Caramel', '#d8891c', 'filet'], ['Banane', '#ffe066', 'morceaux'], ['Myrtilles', '#3d3f9e', 'morceaux'], ['Pistache', '#7fb83a', 'poudre']],
    combien: ['Une gaufre', 'Deux gaufres', 'Trois gaufres', 'Quatre gaufres', 'Cinq gaufres'],
  },
  bretzel: {
    nom: 'Les bretzels', question: 'Quelle forme de bretzel ?', un: 'Le prendre et se promener',
    formes: [['Nœud classique', 'noeud'], ['Bâton', 'baton'], ['Torsade', 'torsade'], ['Anneau', 'anneau'], ['En cœur', 'coeur']],
    garnitures: [['Gros sel', '#ffffff', 'poudre'], ['Sésame', '#f0d9a0', 'poudre'], ['Pavot', '#1c1830', 'poudre'], ['Fromage', '#ffc23a', 'filet'],
      ['Cannelle et sucre', '#c97a3a', 'poudre'], ['Chocolat', '#4a2410', 'filet'], ['Graines de courge', '#4f7a34', 'morceaux']],
    combien: ['Un bretzel', 'Deux bretzels', 'Trois bretzels', 'Quatre bretzels', 'Cinq bretzels'],
  },
  churros: {
    nom: 'Les churros', question: 'Avec quoi ?', un: 'Les prendre et se promener', deux: 'En prendre deux cornets',
    choix: [['Au sucre', '#fff7e8'], ['Au chocolat', '#5a2f16']],
  },
  limonade: {
    nom: 'La buvette', question: 'Quel parfum ?', un: 'La prendre et se promener', deux: 'En prendre deux',
    choix: [['Au citron', '#ffe14d'], ['À la fraise', '#ff6a8a'], ['À la menthe', '#5fd8a8']],
  },
  glace: {
    nom: 'Le glacier', question: 'Composez votre cornet, jusqu’à trois boules.', un: 'La prendre et se promener', deux: 'En prendre deux',
    parfums: [['Vanille', '#ffe9a8'], ['Fraise', '#ff8fb0'], ['Pistache', '#a8d878'], ['Chocolat', '#7a4a2a'], ['Myrtille', '#7a6ad0']],
  },
  ballons: {
    nom: 'Le marchand de ballons', question: 'Quelle couleur ?',
    couleurs: [['Rouge', '#e2475f'], ['Bleu', '#3f7fd8'], ['Jaune', '#ffb52e'], ['Vert', '#3fbf6a'], ['Violet', '#8b4fc4'], ['Rose', '#ff7ab8']],
    formes: [['Rond', 'rond'], ['En cœur', 'coeur'], ['En étoile', 'etoile'], ['Tête de chat', 'chat']],
  },
};

// Les cinq tailles, et ce qu'elles font à la pièce.
const TAILLES = [['Mini', 0.65], ['Petite', 0.85], ['Moyenne', 1.05], ['Grande', 1.4], ['Géante', 1.9]];

// « done » : ce qui suit la commande (le carnet des spécialités du marché, par exemple).
export function compose(park, guest, kind, done) {
  const carte = CARTES[kind];
  const menu = (text, items) => park.fete.open('menu', guest, { title: carte.nom, text, items });
  const give = (options) => {
    guest.take(kind, options);
    done?.();
  };
  const how = (options) => menu('Sur place ou à emporter ?', [
    { label: 'Manger tout de suite', sub: 'Devant le comptoir', run: () => give(options) },
    { label: carte.un, sub: 'Croix vers le bas pour croquer', run: () => give({ ...options, keep: true }) },
    { label: carte.deux, sub: 'Une dans chaque main', run: () => give({ ...options, keep: true, count: 2 }) },
  ]);
  if (carte.formes && carte.garnitures) {
    const order = {}, chosen = [];
    const forme = () => menu(carte.question, carte.formes.map(([label, form]) => ({ label, run: () => { order.form = form; taille(); } })));
    const taille = () => menu('Quelle taille ?', TAILLES.map(([label, size]) => ({ label, run: () => { order.size = size; garnir(); } })));
    const garnir = () => {
      if (chosen.length === 3) return combien();
      const items = carte.garnitures.filter((g) => !chosen.includes(g))
        .map((g) => ({ label: g[0], sub: chosen.length ? 'Ajouter' : 'Première garniture', run: () => { chosen.push(g); garnir(); } }));
      items.unshift(chosen.length ? { label: 'C’est prêt', sub: chosen.map((g) => g[0]).join(', '), run: () => combien() }
        : { label: 'Nature', sub: 'Sans garniture', run: () => combien() });
      menu('Jusqu’à trois garnitures.', items);
    };
    const combien = () => menu('Combien ?', carte.combien.map((label, i) => ({ label, run: () => servir(i + 1) })));
    const servir = (number) => {
      const options = { ...order, number, toppings: chosen.map((g) => ({ color: g[1], style: g[2] })) };
      menu('Sur place ou à emporter ?', [
        { label: 'Manger tout de suite', sub: 'Devant le comptoir', run: () => give(options) },
        { label: number > 1 ? 'Les prendre et se promener' : carte.un, sub: 'Croix vers le bas pour croquer', run: () => give({ ...options, keep: true }) },
      ]);
    };
    return forme();
  }
  if (kind === 'ballons') {
    return menu(carte.question, carte.couleurs.map(([name, color]) => ({
      label: name, run: () => menu('Quelle forme ?', carte.formes.map(([label, shape]) => ({ label, run: () => give({ color, shape, keep: true }) }))),
    })));
  }
  if (kind === 'glace') {
    const scoops = [];
    const next = () => {
      if (scoops.length === 3) return how({ scoops: scoops.map((s) => s[1]) });
      const items = carte.parfums.map((p) => ({ label: p[0], sub: scoops.length ? 'Ajouter cette boule' : 'Première boule', run: () => { scoops.push(p); next(); } }));
      if (scoops.length) items.push({ label: 'C’est prêt', sub: scoops.map((s) => s[0]).join(', '), run: () => how({ scoops: scoops.map((s) => s[1]) }) });
      menu(carte.question, items);
    };
    return next();
  }
  return menu(carte.question, carte.choix.map(([name, color]) => ({ label: name, run: () => how({ color }) })));
}
