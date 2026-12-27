// L'envie de jouer (151 à 200) : missions, trophées, rangs, boutique, chapitres et quêtes.

// Ce qui rapporte, compteur par compteur : [jetons, expérience].
export const GAINS = {
  manèges: [5, 8], voyages: [12, 20], balades: [8, 14], stands: [2, 4], dominos: [6, 10], goûters: [1, 2],
  figures: [1, 2], sauts: [1, 2], tours: [6, 12], anneaux: [1, 2], courses: [15, 25], étoiles: [3, 6],
  ballons: [1, 1], photos: [2, 3], services: [15, 30], clients: [4, 6], poissons: [4, 6], créatures: [6, 10],
  lots: [4, 8], énigmes: [15, 25], machines: [8, 12], quêtes: [30, 60], amitiés: [5, 10], médailles: [10, 20],
};
// Les activités comptées pour la variété d'une visite.
export const KINDS = ['manèges', 'voyages', 'balades', 'stands', 'dominos', 'goûters', 'figures', 'tours', 'services', 'photos', 'étoiles'];

// 156. Les rangs, et l'expérience qu'ils demandent.
export const RANKS = [
  { xp: 0, name: 'Visiteur' },
  { xp: 120, name: 'Apprenti forain' },
  { xp: 400, name: 'Forain' },
  { xp: 900, name: 'Grand forain' },
  { xp: 1800, name: 'Maître forain' },
  { xp: 3500, name: 'Légende de la fête' },
];

// 151. Les missions du carnet : trois à la fois.
export const MISSIONS = [
  { id: 'manèges', text: 'Montez dans 2 manèges', key: 'manèges', goal: 2, prize: 20 },
  { id: 'stands', text: 'Jouez à 3 stands', key: 'stands', goal: 3, prize: 20 },
  { id: 'marche', text: 'Parcourez 300 mètres dans le parc', key: 'marche', goal: 300, prize: 20 },
  { id: 'figures', text: 'Réussissez 3 figures', key: 'figures', goal: 3, prize: 25 },
  { id: 'ballons', text: 'Éclatez 6 ballons', key: 'ballons', goal: 6, prize: 20 },
  { id: 'étoiles', text: 'Trouvez 2 étoiles cachées', key: 'étoiles', goal: 2, prize: 25 },
  { id: 'voyages', text: 'Terminez un grand voyage', key: 'voyages', goal: 1, prize: 35 },
  { id: 'balades', text: 'Partez en balade en bateau', key: 'balades', goal: 1, prize: 25 },
  { id: 'dominos', text: 'Faites tomber un spectacle de dominos', key: 'dominos', goal: 1, prize: 25 },
  { id: 'goûters', text: 'Goûtez 2 friandises', key: 'goûters', goal: 2, prize: 15 },
  { id: 'anneaux', text: 'Traversez 5 anneaux sur les pistes', key: 'anneaux', goal: 5, prize: 30 },
  { id: 'tours', text: 'Bouclez un tour de piste', key: 'tours', goal: 1, prize: 35 },
  { id: 'services', text: 'Rendez un service à un visiteur', key: 'services', goal: 1, prize: 35 },
  { id: 'poissons', text: 'Pêchez un poisson depuis la barque', key: 'poissons', goal: 1, prize: 25 },
  { id: 'clients', text: 'Servez 3 clients à votre stand', key: 'clients', goal: 3, prize: 30 },
  { id: 'photos', text: 'Prenez une photo', key: 'photos', goal: 1, prize: 15 },
  { id: 'lots', text: 'Gagnez un lot à un stand', key: 'lots', goal: 1, prize: 30 },
  { id: 'sauts', text: 'Réussissez 3 grands sauts', key: 'sauts', goal: 3, prize: 30 },
];

// 152. Le défi du jour : plus long, mieux payé.
export const DAILY = [
  { text: 'Montez dans 4 manèges différents ou non', key: 'manèges', goal: 4 },
  { text: 'Jouez à 6 stands', key: 'stands', goal: 6 },
  { text: 'Parcourez 800 mètres dans le parc', key: 'marche', goal: 800 },
  { text: 'Réussissez 8 figures', key: 'figures', goal: 8 },
  { text: 'Trouvez 5 étoiles cachées', key: 'étoiles', goal: 5 },
  { text: 'Traversez 12 anneaux sur les pistes', key: 'anneaux', goal: 12 },
  { text: 'Terminez 2 grands voyages', key: 'voyages', goal: 2 },
  { text: 'Servez 8 clients à votre stand', key: 'clients', goal: 8 },
];
export const DAILY_PRIZE = 60;

// 157. Les trophées : un nom, la condition, et la tenue qu'ils débloquent parfois (196).
export const TROPHIES = [
  { id: 'premier-saut', name: 'Premier envol', what: 'Réussir un premier grand saut', key: 'sauts', goal: 1 },
  { id: 'mille', name: 'Mille dominos', what: 'Faire tomber mille dominos', key: 'pièces', goal: 1000, outfit: 'magicien' },
  { id: 'tour', name: 'Tour complet', what: 'Boucler un tour de piste', key: 'tours', goal: 1, outfit: 'pilote' },
  { id: 'manèges', name: 'Habitué des manèges', what: 'Monter dix fois dans un manège', key: 'manèges', goal: 10 },
  { id: 'voyageur', name: 'Grand voyageur', what: 'Terminer cinq grands voyages', key: 'voyages', goal: 5, outfit: 'explorateur' },
  { id: 'matelot', name: 'Matelot', what: 'Faire cinq balades en bateau', key: 'balades', goal: 5, outfit: 'capitaine' },
  { id: 'forain', name: 'Pilier des stands', what: 'Jouer vingt fois aux stands', key: 'stands', goal: 20 },
  { id: 'étoiles10', name: 'Dix étoiles', what: 'Trouver dix étoiles cachées', key: 'étoiles', goal: 10 },
  { id: 'étoiles50', name: 'Cinquante étoiles', what: 'Trouver cinquante étoiles cachées', key: 'étoiles', goal: 50 },
  { id: 'étoiles100', name: 'Les cent étoiles', what: 'Trouver les cent étoiles cachées', key: 'étoiles', goal: 100, outfit: 'astre' },
  { id: 'ami', name: 'Cœur de la fête', what: 'Gagner quinze points d’amitié', key: 'amitiés', goal: 15 },
  { id: 'pêcheur', name: 'Belle pêche', what: 'Pêcher dix poissons', key: 'poissons', goal: 10 },
  { id: 'photographe', name: 'Œil vif', what: 'Photographier six créatures', key: 'créatures', goal: 6 },
  { id: 'trésor', name: 'Chercheur de trésor', what: 'Terminer la chasse au trésor', key: 'trésors', goal: 1 },
  { id: 'enquête', name: 'Fin limier', what: 'Retrouver la mascotte', key: 'enquêtes', goal: 1 },
  { id: 'services', name: 'Toujours serviable', what: 'Rendre cinq services', key: 'services', goal: 5 },
  { id: 'médailles', name: 'Trois fois l’or', what: 'Décrocher trois médailles d’or', key: 'ors', goal: 3 },
  { id: 'lumière', name: 'Gardien des lumières', what: 'Rallumer toute la fête', key: 'lumières', goal: 7, outfit: 'lumière' },
];

// 181. Les objectifs secrets : on ne les découvre qu'en les réussissant.
export const SECRETS = [
  { id: 'cime', name: 'La tête dans les nuages', what: 'Monter dans la plus grande des grandes roues', key: 'titan', goal: 1 },
  { id: 'relève', name: 'On se relève toujours', what: 'Tomber trois fois et continuer', key: 'chutes', goal: 3 },
  { id: 'baleine', name: 'Le chant des profondeurs', what: 'Photographier la baleine', key: 'baleines', goal: 1 },
  { id: 'vol', name: 'Plus haut que les toits', what: 'Voler à plus de quinze mètres', key: 'envol', goal: 1 },
  { id: 'nuit', name: 'Couche-tard', what: 'Se promener en soirée', key: 'soirées', goal: 1 },
  { id: 'dompteur', name: 'Meilleur ami', what: 'Apprendre tous les tours à votre compagnon', key: 'dressage', goal: 4 },
  { id: 'variété', name: 'Touche-à-tout', what: 'Six activités différentes dans la même visite', key: 'variété', goal: 1 },
];

// 182. La première fois de chaque chose.
export const FIRSTS = {
  manèges: 'Premier manège', voyages: 'Premier grand voyage', balades: 'Première balade', stands: 'Premier stand',
  dominos: 'Première grande chute de dominos', goûters: 'Première friandise', figures: 'Première figure', sauts: 'Premier grand saut',
  étoiles: 'Première étoile', ballons: 'Premier ballon éclaté', tours: 'Premier tour de piste', anneaux: 'Premier anneau',
  services: 'Premier service rendu', clients: 'Premier client servi', poissons: 'Premier poisson', photos: 'Première photo',
  créatures: 'Première créature photographiée', courses: 'Première course gagnée', énigmes: 'Première énigme résolue', médailles: 'Première médaille',
};

// 160. Les badges : un par famille d'activité, en trois paliers.
export const BADGES = [
  ['manèges', 'Manèges', [3, 15, 40]], ['voyages', 'Voyages', [2, 8, 20]], ['balades', 'Balades', [2, 8, 20]], ['stands', 'Stands', [5, 25, 80]],
  ['dominos', 'Dominos', [2, 10, 30]], ['figures', 'Figures', [10, 50, 200]], ['étoiles', 'Étoiles', [10, 40, 100]], ['services', 'Services', [1, 5, 15]],
];
export const LEVELS_OF_BADGE = ['bronze', 'argent', 'or'];

// 154, 180, 196, 197, 198. La boutique, en jetons seulement.
export const OUTFITS = {
  marin: { name: 'Marinière', price: 40, look: { shirt: '#f4f1ea', pants: '#35456b', shoes: '#e2475f', cap: true, capColor: '#2b2f45' } },
  soleil: { name: 'Tenue soleil', price: 60, look: { shirt: '#f2b42c', pants: '#c0405a', shoes: '#f4f1ea', cap: true, capColor: '#e2475f' } },
  forêt: { name: 'Tenue forêt', price: 60, look: { shirt: '#4f7a3a', pants: '#7a5a3a', shoes: '#2b2b33', cap: true, capColor: '#22b39a' } },
  nuit: { name: 'Tenue nuit étoilée', price: 90, look: { shirt: '#2b2f45', pants: '#2b2b33', shoes: '#f2b42c', cap: true, capColor: '#7c5cd6' } },
  // 196. Celles-ci ne s'achètent pas : un exploit les offre.
  magicien: { name: 'Tenue de magicien', feat: 'mille', look: { shirt: '#7c5cd6', pants: '#2b2f45', shoes: '#f2b42c', cap: true, capColor: '#f2b42c' } },
  pilote: { name: 'Tenue de pilote', feat: 'tour', look: { shirt: '#e2475f', pants: '#2b2b33', shoes: '#f4f1ea', cap: true, capColor: '#e2475f', glasses: 'carrees' } },
  explorateur: { name: 'Tenue d’explorateur', feat: 'voyageur', look: { shirt: '#c98d66', pants: '#4f7a3a', shoes: '#6b4a2a', cap: true, capColor: '#d8cdb8' } },
  capitaine: { name: 'Tenue de capitaine', feat: 'matelot', look: { shirt: '#35456b', pants: '#f4f1ea', shoes: '#2b2b33', cap: true, capColor: '#f4f1ea' } },
  astre: { name: 'Tenue d’étoile', feat: 'étoiles100', look: { shirt: '#ffd23f', pants: '#f4f1ea', shoes: '#f2b42c', cap: true, capColor: '#ffd23f' } },
  lumière: { name: 'Tenue de lumière', feat: 'lumière', look: { shirt: '#ff7ab8', pants: '#3f7fd8', shoes: '#ffd23f', cap: false, hair: '#e2589a' } },
};
export const VEHICLES = { tapis: { name: 'Tapis volant', price: 220 }, jetpack: { name: 'Jetpack', price: 380 } };
export const EFFECTS = {
  étoiles: { name: 'Traînée d’étoiles', price: 80, colors: ['#ffd23f', '#fff4d8'] },
  bulles: { name: 'Traînée de bulles', price: 60, colors: ['#9fe0ff', '#eef9ff'] },
  arcenciel: { name: 'Traînée arc-en-ciel', price: 150, colors: ['#ff4f6e', '#ffb52e', '#ffe04a', '#4cd07d', '#4aa8ff', '#9b6bff'] },
};
export const PARCELS = { fontaine: { name: 'Une fontaine lumineuse', price: 180 }, jardin: { name: 'Un jardin fleuri', price: 130 }, manège: { name: 'Un petit carrousel', price: 380 }, statue: { name: 'La statue du forain', price: 260 }, kiosque: { name: 'Un kiosque à musique', price: 240 }, arche: { name: 'Une arche de lampions', price: 100 } };
export const ROOM = {
  mur: { name: 'Couleur des murs', options: [['#f4d9c6', 'Pêche'], ['#cfe6f7', 'Ciel'], ['#d8f0d2', 'Menthe'], ['#e7d8fb', 'Lilas'], ['#2b2f55', 'Nuit']] },
  sol: { name: 'Couleur du tapis', options: [['#c0405a', 'Rouge'], ['#2a6f86', 'Bleu'], ['#4f7a3a', 'Vert'], ['#7a5a3a', 'Brun']] },
  lumière: { name: 'Guirlandes', options: [['#ffd27a', 'Or'], ['#9fd8ff', 'Givre'], ['#ff9ac0', 'Rose'], ['#b9ff9a', 'Luciole']] },
};
export const COMPANION_PRICE = 50;
export const PET_PRICE = 160;
export const TRICKS = [{ id: 'assis', name: 'Assis' }, { id: 'saut', name: 'Saute' }, { id: 'tour', name: 'Tourne' }, { id: 'roulade', name: 'Roulade' }];

// 199 et 200. Sept chapitres ; chacun rallume un quartier de la fête.
export const CHAPTERS = [
  { id: 1, title: 'La fête s’est assoupie', light: 'La Place', story: 'Cette nuit, le Grand Phare s’est éteint. Tourbi compte sur vous : la fête se rallume avec ce que l’on y vit. Commencez par faire un tour.',
    tasks: [{ text: 'Monter dans un manège', key: 'manèges', goal: 1 }, { text: 'Goûter une friandise', key: 'goûters', goal: 1 }] },
  { id: 2, title: 'Le rire des stands', light: 'La Fête foraine', story: 'Les forains n’ont plus personne à qui parler. Une partie, et les guirlandes de la grande allée reprendront.',
    tasks: [{ text: 'Jouer à trois stands', key: 'stands', goal: 3 }, { text: 'Trouver trois étoiles cachées', key: 'étoiles', goal: 3 }] },
  { id: 3, title: 'Les amis du parc', light: 'Le Village des Frissons', story: 'Nina, Marcel, Zoé et Paco connaissent chaque recoin. Allez les voir, et rendez service autour de vous.',
    tasks: [{ text: 'Gagner trois points d’amitié', key: 'amitiés', goal: 3 }, { text: 'Rendre un service', key: 'services', goal: 1 }] },
  { id: 4, title: 'Au fil de l’eau', light: 'Le Lagon', story: 'Le lagon garde le reflet du Phare. Partez en bateau et rapportez un poisson pour l’aquarium.',
    tasks: [{ text: 'Faire une balade en bateau', key: 'balades', goal: 1 }, { text: 'Pêcher un poisson', key: 'poissons', goal: 1 }] },
  { id: 5, title: 'Plus loin, plus haut', light: 'Les Grandes Roues', story: 'Du haut des roues et au bout des voyages, on voit où la lumière manque.',
    tasks: [{ text: 'Terminer un grand voyage', key: 'voyages', goal: 1 }, { text: 'Photographier une créature', key: 'créatures', goal: 1 }] },
  { id: 6, title: 'La grande glisse', light: 'La Glisse', story: 'Les pistes dorment depuis trop longtemps. Réveillez-les à toute allure.',
    tasks: [{ text: 'Boucler un tour de piste', key: 'tours', goal: 1 }, { text: 'Traverser cinq anneaux', key: 'anneaux', goal: 5 }] },
  { id: 7, title: 'Le Grand Phare', light: 'Le Grand Phare', story: 'Il ne manque qu’une dernière chute de dominos et une belle pièce de vos souvenirs pour rallumer le Phare.',
    tasks: [{ text: 'Faire tomber un spectacle de dominos', key: 'dominos', goal: 1 }, { text: 'Trouver dix étoiles cachées', key: 'étoiles', goal: 10 }] },
];

// 175. La chasse au trésor : cinq indices, cinq lieux.
export const TREASURE = [
  { clue: 'Là où l’eau joue au milieu de la Place, cherchez le premier papier.', at: [0, 0], r: 6 },
  { clue: 'Au pied de la roue la plus ancienne, un second papier attend.', at: [-80, 64], r: 14 },
  { clue: 'Là où l’on saute et rebondit, levez les yeux vers le troisième.', at: [21, -17], r: 6 },
  { clue: 'Au bord du lagon, sur le sable, le quatrième s’est échoué.', at: [50, -32], r: 8 },
  { clue: 'Le trésor dort au bout de la grande allée de la fête, là où les stands s’arrêtent.', at: [0, -96], r: 7 },
];

// 176. L'enquête : quatre témoins, puis la cachette.
export const WITNESSES = [
  { name: 'La vendeuse de ballons', at: [-11, -16], says: '« Tourbi est passé en courant, vers le carrousel. Il serrait quelque chose de doré. »' },
  { name: 'Le musicien', at: [27, 52], says: '« Il a demandé où le bruit était le plus doux. Je lui ai indiqué les arbres, du côté des grandes roues. »' },
  { name: 'La jardinière', at: [-52, 44], says: '« Il m’a emprunté une couverture. Il disait qu’on voit mieux les étoiles près de la tour d’envol. »' },
  { name: 'L’agent du parc', at: [-96, -92], says: '« Une petite ombre dormait derrière les caisses, tout près d’ici. Regardez du côté de la forêt. »' },
];
export const HIDEOUT = [-112, -106];

// 178. Les amis à qui rendre visite.
export const FRIENDS = [
  { id: 'nina', name: 'Nina', job: 'jongleuse', at: [-9, 16], lines: ['Bonjour ! Je répète avec trois balles.', 'Vous revoilà ! Quatre balles, maintenant.', 'J’ai gardé votre place au premier rang.', 'Je vous apprends mon secret : ne pas regarder ses mains.', 'Vous faites partie de la troupe.'] },
  { id: 'marcel', name: 'Marcel', job: 'forain', at: [9, -30], lines: ['Alors, on tente sa chance ?', 'Ah, mon habitué !', 'Je vous ai mis une peluche de côté.', 'Entre forains, on se serre les coudes.', 'La baraque est un peu la vôtre.'] },
  { id: 'zoe', name: 'Zoé', job: 'coureuse', at: [13, -10], lines: ['Les pistes, c’est là que je m’entraîne.', 'Vous prenez bien vos virages.', 'On se mesure quand vous voulez.', 'Vous allez finir par me battre.', 'Personne ne me suit comme vous.'] },
  { id: 'paco', name: 'Paco', job: 'pêcheur', at: [46, -24], lines: ['Chut, ça mord.', 'La patience, voilà tout.', 'La carpe dorée aime le matin.', 'Je vous prête ma meilleure ligne.', 'Vous pêchez comme un ancien.'] },
];
export const FRIEND_GIFTS = [null, 10, 20, 30, 40, 80];

// 177. Les services : un objet à retrouver et à rapporter, ou une photo à prendre.
export const SERVICES = [
  { id: 'ballon', who: 'Lila', at: [6, 22], ask: 'Mon ballon s’est envolé vers les arches, près de la grande allée !', item: 'le ballon rouge', from: [-4, -26], thanks: 'Mon ballon ! Merci.' },
  { id: 'doudou', who: 'Tom', at: [-18, 10], ask: 'J’ai perdu mon ours près du kiosque fleuri.', item: 'l’ours en peluche', from: [-30, 24], thanks: 'Il m’avait manqué. Merci !' },
  { id: 'photo', who: 'La famille Morel', at: [16, 18], ask: 'Pourriez-vous nous prendre en photo tous ensemble ?', item: null, thanks: 'Elle ira au-dessus de la cheminée !' },
  { id: 'clés', who: 'M. Bernard', at: [-28, -18], ask: 'Mes clés ont dû tomber près du mini-golf de la plage.', item: 'un trousseau de clés', from: [164, 62.5], thanks: 'Sans vous, je dormais dehors.' },
  { id: 'chapeau', who: 'Mme Rose', at: [30, 6], ask: 'Un coup de vent a emporté mon chapeau vers le carrousel.', item: 'le chapeau à fleurs', from: [20, 48], thanks: 'Il me va toujours aussi bien, n’est-ce pas ?' },
];

// 179. Les commandes à servir à votre stand.
export const DISHES = ['Barbe à papa', 'Pomme d’amour', 'Crêpe', 'Glace', 'Limonade', 'Gaufre'];
export const CUSTOMERS = ['Un petit garçon', 'Une dame au chapeau', 'Un couple', 'Un grand-père', 'Une musicienne', 'Des jumelles', 'Un marin', 'Une cycliste'];

// 189. Les missions à bord des grands voyages : photographier les créatures.
export const VOYAGE_MISSIONS = {
  dinos: { text: 'Photographiez trois dinosaures différents', goal: 3 },
  ocean: { text: 'Photographiez la baleine', goal: 1, only: 'Baleine' },
  nuages: { text: 'Photographiez deux habitants du ciel', goal: 2 },
  espace: { text: 'Photographiez une merveille de l’espace', goal: 1 },
  foret: { text: 'Photographiez deux habitants de la forêt', goal: 2 },
  neige: { text: 'Photographiez un habitant des glaces', goal: 1 },
  canyon: { text: 'Photographiez un habitant du désert', goal: 1 },
  ville: { text: 'Photographiez une curiosité de la ville', goal: 1 },
  volcan: { text: 'Photographiez une merveille du volcan', goal: 1 },
  bonbons: { text: 'Photographiez une douceur géante', goal: 1 },
  corps: { text: 'Photographiez un habitant du corps humain', goal: 1 },
  muraille: { text: 'Photographiez deux habitants de la Grande Muraille', goal: 2 },
  petra: { text: 'Photographiez un chameau', goal: 1, only: 'Chameau' },
  christ: { text: 'Photographiez deux curiosités de Rio', goal: 2 },
  machu: { text: 'Photographiez deux trésors du Machu Picchu', goal: 2 },
  chichen: { text: 'Photographiez le jaguar', goal: 1, only: 'Jaguar' },
  colisee: { text: 'Photographiez le lion et un gladiateur', goal: 2 },
  taj: { text: 'Photographiez un paon', goal: 1, only: 'Paon' },
};

// 193. Les énigmes : une file coupée, et trois places possibles pour la pièce manquante.
export const PUZZLES = [
  { id: 'pont', name: 'La pièce du pont', before: [[-6, 0], [-1.2, 0]], after: [[0, 0], [6, 0]], choices: [[-0.6, 0], [-0.6, 1.2], [1.4, -0.4]] },
  { id: 'virage', name: 'Le virage', before: [[-5, -4], [-1, -4], [1.6, -3]], after: [[2.4, -1.9], [3, 3], [0, 5]], choices: [[2.0, -2.45], [1.2, -1.6], [3.0, -3.0]] },
  { id: 'fourche', name: 'La dernière marche', before: [[-6, 3], [-3, 1], [0, 1]], after: [[1.25, 1], [4, -1], [6, -4]], choices: [[0.62, 1], [0.6, 2], [0.2, -0.3]] },
];
