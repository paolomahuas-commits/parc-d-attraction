// Aux comptoirs des marchands, on compose sa commande : garniture, boules, couleur et forme du
// ballon, puis on la mange sur place ou on part se promener avec, à une ou deux à la fois.
export const CARTES = {
  crepes: {
    nom: 'La crêperie', question: 'Quelle crêpe vous fait envie ?', un: 'La prendre et se promener', deux: 'En prendre deux',
    choix: [['Au sucre', '#fff7e8'], ['Au Nutella', '#4a2410'], ['À la confiture', '#c22e4a'], ['À la chantilly', '#ffffff']],
  },
  gaufre: {
    nom: 'Les gaufres', question: 'Quelle gaufre vous fait envie ?', un: 'La prendre et se promener', deux: 'En prendre deux',
    choix: [['Au sucre', '#fff7e8'], ['Au chocolat', '#5a2f16'], ['À la chantilly', '#ffffff'], ['Aux fraises', '#d81f3c']],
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
